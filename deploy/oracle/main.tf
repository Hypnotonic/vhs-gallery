# The whole Oracle Cloud server of VHS Gallery: network, firewall, machine, Coolify.
# Made for Oracle Resource Manager (Stacks), which signs in by itself and fills in
# tenancy_ocid, compartment_ocid and region. Everything stays within Always Free.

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
  description = "Your own public IPv4 address, such as 203.0.113.7. Only it can reach SSH and the Coolify panel."

  validation {
    condition     = can(cidrnetmask("${var.my_ip}/32"))
    error_message = "Enter one IPv4 address without a mask, such as 203.0.113.7."
  }
}

variable "availability_domain" {
  type        = number
  default     = 1
  description = "1, 2 or 3. If Oracle is out of capacity, change it and apply again."

  validation {
    condition     = contains([1, 2, 3], var.availability_domain)
    error_message = "Enter 1, 2 or 3."
  }
}

variable "ocpus" {
  type        = number
  default     = 1
  description = "Processors. Always Free allows 2 in total."

  validation {
    condition     = contains([1, 2], var.ocpus)
    error_message = "Enter 1 or 2: more is not free."
  }
}

variable "memory_gb" {
  type        = number
  default     = 6
  description = "Memory in GB. Always Free allows 12 in total."

  validation {
    condition     = var.memory_gb >= 4 && var.memory_gb <= 12
    error_message = "Enter 4 to 12: more is not free."
  }
}

provider "oci" {
  region = var.region
}

locals {
  open_ports  = [80, 443]
  owner_ports = [22, 8000, 6001, 6002]
}

data "oci_identity_availability_domains" "all" {
  compartment_id = var.tenancy_ocid
}

data "oci_core_images" "ubuntu" {
  compartment_id           = var.compartment_ocid
  operating_system         = "Canonical Ubuntu"
  operating_system_version = "24.04"
  shape                    = "VM.Standard.A1.Flex"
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

  # SSH and the Coolify panel, for the owner only.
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
  shape               = "VM.Standard.A1.Flex"

  shape_config {
    ocpus         = var.ocpus
    memory_in_gbs = var.memory_gb
  }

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
    user_data = base64encode(<<-EOT
      #!/bin/bash
      export HOME=/root
      curl -fsSL https://cdn.coollabs.io/coolify/install.sh -o /root/coolify-install.sh \
        && bash /root/coolify-install.sh > /var/log/coolify-install.log 2>&1
    EOT
    )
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

output "coolify" {
  description = "Opens about ten minutes after the server is created. Register at once."
  value       = "http://${oci_core_instance.main.public_ip}:8000"
}
