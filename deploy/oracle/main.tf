# The whole Oracle Cloud server of VHS Gallery: network, firewall, machine, Docker.
# Everything stays within Always Free. The machine is small (1 GB of memory), so the
# site is built elsewhere and only runs here.

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    oci = {
      source  = "oracle/oci"
      version = ">= 6.0.0"
    }
  }
}

variable "tenancy_ocid" {
  type = string
}

variable "compartment_ocid" {
  type = string
}

variable "region" {
  type = string
}

variable "ssh_public_key" {
  type        = string
  description = "Contents of the .pub file, one line that starts with ssh-rsa or ssh-ed25519. Never the private key."

  validation {
    condition     = can(regex("^(ssh-rsa|ssh-ed25519) ", var.ssh_public_key))
    error_message = "Paste the public key: one line that starts with ssh-rsa or ssh-ed25519."
  }
}

variable "my_ip" {
  type        = string
  description = "Your own public IPv4 address, such as 203.0.113.7. Only it can reach SSH."

  validation {
    condition     = can(cidrnetmask("${var.my_ip}/32"))
    error_message = "Enter one IPv4 address without a mask, such as 203.0.113.7."
  }
}

variable "availability_domain" {
  type        = number
  default     = 2
  description = "1, 2 or 3. In Frankfurt only 2 has the free E2.1.Micro."

  validation {
    condition     = contains([1, 2, 3], var.availability_domain)
    error_message = "Enter 1, 2 or 3."
  }
}

provider "oci" {
  region = var.region
}

locals {
  shape       = "VM.Standard.E2.1.Micro"
  open_ports  = [80, 443]
  owner_ports = [22]
}

data "oci_identity_availability_domains" "all" {
  compartment_id = var.tenancy_ocid
}

data "oci_core_images" "ubuntu" {
  compartment_id           = var.compartment_ocid
  operating_system         = "Canonical Ubuntu"
  operating_system_version = "24.04"
  shape                    = local.shape
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}

resource "oci_core_vcn" "main" {
  compartment_id = var.compartment_ocid
  display_name   = "vhs-gallery"
  cidr_blocks    = ["10.1.0.0/16"]
}

resource "oci_core_internet_gateway" "main" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.main.id
  display_name   = "vhs-gallery"
}

resource "oci_core_route_table" "main" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.main.id
  display_name   = "vhs-gallery"

  route_rules {
    destination       = "0.0.0.0/0"
    network_entity_id = oci_core_internet_gateway.main.id
  }
}

resource "oci_core_security_list" "main" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.main.id
  display_name   = "vhs-gallery"

  egress_security_rules {
    destination = "0.0.0.0/0"
    protocol    = "all"
  }

  # The site itself, for everybody.
  dynamic "ingress_security_rules" {
    for_each = local.open_ports
    content {
      source   = "0.0.0.0/0"
      protocol = "6" # TCP
      tcp_options {
        min = ingress_security_rules.value
        max = ingress_security_rules.value
      }
    }
  }

  # SSH, for the owner only.
  dynamic "ingress_security_rules" {
    for_each = local.owner_ports
    content {
      source   = "${var.my_ip}/32"
      protocol = "6" # TCP
      tcp_options {
        min = ingress_security_rules.value
        max = ingress_security_rules.value
      }
    }
  }

  # "Fragmentation needed": without it large transfers can hang.
  ingress_security_rules {
    source   = "0.0.0.0/0"
    protocol = "1" # ICMP
    icmp_options {
      type = 3
      code = 4
    }
  }
}

resource "oci_core_subnet" "main" {
  compartment_id    = var.compartment_ocid
  vcn_id            = oci_core_vcn.main.id
  display_name      = "vhs-gallery"
  cidr_block        = "10.1.0.0/24"
  route_table_id    = oci_core_route_table.main.id
  security_list_ids = [oci_core_security_list.main.id]
}

resource "oci_core_instance" "main" {
  compartment_id      = var.compartment_ocid
  availability_domain = data.oci_identity_availability_domains.all.availability_domains[var.availability_domain - 1].name
  display_name        = "vhs-gallery"
  shape               = local.shape

  source_details {
    source_type             = "image"
    source_id               = data.oci_core_images.ubuntu.images[0].id
    boot_volume_size_in_gbs = 200 # everything Always Free gives
    boot_volume_vpus_per_gb = 10
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.main.id
    assign_public_ip = true
  }

  metadata = {
    ssh_authorized_keys = trimspace(var.ssh_public_key)
    # Git on Windows may save this file with CRLF, and Linux cannot run such a script.
    user_data = base64encode(replace(<<-EOT
      #!/bin/bash
      exec > /var/log/vhs-setup.log 2>&1
      set -ex
      # 1 GB of memory is not enough without it
      fallocate -l 4G /swapfile
      chmod 600 /swapfile
      mkswap /swapfile
      swapon /swapfile
      echo '/swapfile none swap sw 0 0' >> /etc/fstab
      curl -fsSL --retry 5 https://get.docker.com -o /root/get-docker.sh
      sh /root/get-docker.sh
      usermod -aG docker ubuntu
      touch /var/lib/vhs-ready
    EOT
    , "\r\n", "\n"))
  }

  # The disk holds the photos. A newer Ubuntu image or an edited variable must not
  # replace the machine, and "Destroy" must not delete it.
  preserve_boot_volume = true

  lifecycle {
    prevent_destroy = true
    ignore_changes  = [availability_domain, source_details, metadata]
  }
}

output "server_ip" {
  value = oci_core_instance.main.public_ip
}
