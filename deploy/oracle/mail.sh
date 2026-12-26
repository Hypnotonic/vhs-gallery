#!/bin/bash
# Lets the site send emails through a Gmail address. Run it on the server:
#   bash ~/vhs-gallery/deploy/oracle/mail.sh
# It needs an app password: https://myaccount.google.com/apppasswords
# Nothing is saved until a test letter has gone out.
set -euo pipefail
cd "$(dirname "$0")"

read -rp "Gmail address: " address
read -rsp "App password (16 letters, not shown): " password
echo
if [[ ! $address =~ ^[^[:space:]\<\>\"\']+@[^[:space:]\<\>\"\']+$ || -z $password ]]; then
  echo "An address and an app password are needed." >&2
  exit 1
fi

echo "Sending a test letter to $address..."
# Through stdin, so that the password is not in the list of processes
url=$(printf '%s\n%s\n' "$address" "$password" | docker compose exec -T server node -e '
  const [address, password] = require("fs").readFileSync(0, "utf8").split("\n");
  const code = (text) => encodeURIComponent(text).replace(/\x27/g, "%27");
  const url = `smtps://${code(address.trim())}:${code(password.replace(/\s/g, ""))}@smtp.gmail.com:465`;
  require("nodemailer").createTransport(url).sendMail({
    from: `VHS Gallery <${address.trim()}>`,
    to: address.trim(),
    subject: "VHS Gallery can send emails",
    text: "This is a test letter. Links for new passwords will come from this address.",
  }).then(() => console.log(url), (error) => {
    console.error(error.message);
    process.exit(1);
  });
') || { echo "The letter was not sent, nothing has changed." >&2; exit 1; }

umask 077
{
  grep -vE '^(SMTP_URL|MAIL_FROM)=' .env || true
  echo "SMTP_URL='$url'"
  echo "MAIL_FROM='VHS Gallery <$address>'"
} > .env.new
mv .env.new .env
docker compose up -d server
echo "Done. Look for the test letter in $address, in spam too."
