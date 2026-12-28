#!/usr/bin/env bash
# Run in a local terminal. Passwords never go in arguments, Git or shell history.
set +x
set -euo pipefail
umask 077
repo=ufocoder/deus-catalyst
keystore=${1:-"$HOME/.android/keys/deus-catalyst-release.jks"}
alias=deus-catalyst
here=$(cd "$(dirname "$0")" && pwd)
[[ -f "$keystore" ]] || { echo "Не найден файл $keystore" >&2; exit 1; }
command -v gh >/dev/null || { echo 'Установите GitHub CLI (gh)' >&2; exit 1; }
if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  gh auth login --hostname github.com --web --git-protocol ssh --skip-ssh-key
fi
# Check access before asking for the private credentials.
gh api "repos/$repo/actions/secrets/public-key" --silent
if [[ $# == 0 && $(uname -s) == Darwin ]]; then
  store=$(security find-generic-password -a deus-catalyst -s io.github.ufocoder.deuscatalyst.release -w)
  key=$store
else
  IFS= read -rs -p 'Пароль хранилища JKS: ' store
  printf '\n'
  IFS= read -rs -p 'Пароль ключа (Enter, если совпадает): ' key
  printf '\n'
  key=${key:-$store}
fi
[[ -n "$store" ]] || exit 1
export STORE_PASSWORD="$store" KEY_PASSWORD="$key"
args=(-storetype JKS -keystore "$keystore" -alias "$alias" -storepass:env STORE_PASSWORD)
actual=$(keytool -exportcert "${args[@]}" | shasum -a 256 | cut -d ' ' -f1)
[[ "$actual" == "$(cat "$here/certificate.sha256")" ]] || { echo 'Отпечаток не совпадает. Секреты не изменены.' >&2; exit 1; }
# A local certificate request proves the key password works. Discard the request.
keytool -certreq "${args[@]}" -keypass:env KEY_PASSWORD </dev/null >/dev/null
unset STORE_PASSWORD KEY_PASSWORD
printf 'GitHub Actions — %s, SHA-256 %s\n' "$repo" "$actual"
printf '%s' "$alias" | gh secret set ANDROID_KEY_ALIAS --repo "$repo"
printf '%s' "$store" | gh secret set ANDROID_STORE_PASSWORD --repo "$repo"
printf '%s' "$key" | gh secret set ANDROID_KEY_PASSWORD --repo "$repo"
base64 < "$keystore" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 --repo "$repo"
gh secret list --repo "$repo" --json name --jq '.[].name | select(startswith("ANDROID_"))'
