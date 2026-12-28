#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${KEYSTORE:?Missing ANDROID_KEYSTORE_BASE64}"
: "${STORE_PASSWORD:?Missing ANDROID_STORE_PASSWORD}"
: "${KEY_ALIAS:?Missing ANDROID_KEY_ALIAS}"
: "${KEY_PASSWORD:?Missing ANDROID_KEY_PASSWORD}"

input=${1:?Expected aligned APK}
output=${2:?Expected output APK}
expected=$(cat "$(dirname "$0")/certificate.sha256")
[[ "$expected" =~ ^[0-9a-f]{64}$ ]] || { echo 'Invalid pinned certificate digest' >&2; exit 1; }

tmp=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/deus-sign.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
printf '%s' "$KEYSTORE" | base64 --decode > "$tmp/release.jks"
unset KEYSTORE

# Check the key before signing, then independently check the final APK.
keytool -exportcert -keystore "$tmp/release.jks" -storetype JKS -alias "$KEY_ALIAS" \
  -storepass:env STORE_PASSWORD -file "$tmp/cert.der"
actual=$(shasum -a 256 "$tmp/cert.der" | cut -d ' ' -f1)
[[ "$actual" == "$expected" ]] || { echo 'Unexpected keystore certificate' >&2; exit 1; }

apksigner sign --ks "$tmp/release.jks" --ks-type JKS --ks-key-alias "$KEY_ALIAS" \
  --ks-pass env:STORE_PASSWORD --key-pass env:KEY_PASSWORD \
  --out "$tmp/signed.apk" "$input"
unset STORE_PASSWORD KEY_PASSWORD
apksigner verify --verbose --print-certs "$tmp/signed.apk" > "$tmp/verification"
# Require a single signer and ignore public-key and source-stamp digests.
signers=$(sed -nE 's/^Signer #[0-9]+ certificate SHA-256 digest: ([[:xdigit:]]+)$/\1/p' "$tmp/verification" | tr 'A-F' 'a-f')
[[ "$signers" == "$expected" ]] || { echo 'Unexpected APK signer(s)' >&2; exit 1; }
echo "Verified APK certificate SHA-256 $expected"
mv "$tmp/signed.apk" "$output"
