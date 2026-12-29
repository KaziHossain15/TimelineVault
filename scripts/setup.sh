#!/usr/bin/env bash
# Creates .env.local for this laptop and (optionally) starts the vault in Docker.
# Run from anywhere: ./scripts/setup.sh
set -euo pipefail

cd "$(dirname "$0")/.."
ENV_FILE=".env.local"

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
fail() { printf '\033[31m%s\033[0m\n' "$1" >&2; exit 1; }

# Must match normalizePhrase() in src/lib/phrase.ts: NFC, lowercase, all whitespace removed.
hash_phrase() {
  perl -CSA -MUnicode::Normalize -MDigest::SHA=sha256_hex -MEncode=encode -e '
    my $s = lc NFC($ARGV[0]);
    $s =~ s/\s+//g;
    print sha256_hex(encode("UTF-8", $s));
  ' "$1"
}

if [[ "${1:-}" == "--hash" ]]; then
  hash_phrase "${2:?usage: setup.sh --hash \"phrase\"}"
  echo
  exit 0
fi

bold "Timeline Vault setup"
echo "You need the Supabase Project URL and the publishable (anon) key from"
echo "Supabase dashboard -> Project Settings -> API. Never use the service_role/secret key."
echo "Use the Project URL only, like https://xxxx.supabase.co — not the /rest/v1 API URL."
echo

if [[ -f "$ENV_FILE" ]]; then
  read -r -p "$ENV_FILE already exists. Overwrite it? [y/N] " answer
  [[ "$answer" =~ ^[Yy]$ ]] || { echo "Keeping the existing $ENV_FILE."; exit 0; }
fi

# Accept the dashboard Project URL, or a pasted API URL such as .../rest/v1/.
# The JS client needs only the origin: https://<project-ref>.supabase.co
normalize_project_url() {
  local raw="$1"
  raw="${raw#"${raw%%[![:space:]]*}"}"
  raw="${raw%"${raw##*[![:space:]]}"}"
  raw="${raw%%\?*}"
  raw="${raw%%#*}"
  [[ "$raw" =~ ^https://[^/[:space:]]+ ]] || return 1
  printf '%s' "${BASH_REMATCH[0]}"
}

read -r -p "Supabase Project URL (https://xxxx.supabase.co, no /rest/v1): " url
normalized="$(normalize_project_url "$url")" || fail "The URL must start with https:// and look like https://xxxx.supabase.co"
if [[ "$normalized" != "${url%/}" && "$normalized" != "$url" ]]; then
  echo "Using Project URL $normalized (removed the extra path from the value you pasted)."
fi
url="$normalized"

read -r -p "Supabase publishable / anon key: " key
[[ -n "$key" ]] || fail "The key is required."
[[ "$key" != sb_secret_* ]] || fail "That is a secret key. Use the publishable (anon) key instead."
if [[ "$key" == *.*.* ]]; then
  payload="$(printf '%s' "$key" | cut -d. -f2 | tr '_-' '/+')"
  while (( ${#payload} % 4 )); do payload="${payload}="; done
  if printf '%s' "$payload" | base64 -d 2>/dev/null | grep -q '"service_role"'; then
    fail "That is the service_role key. Use the anon key instead."
  fi
fi

echo
echo "Choose the shared secret phrase (both laptops must use the same one)."
echo "Capital letters and spaces are ignored when you type it later."
read -r -s -p "Secret phrase: " phrase; echo
read -r -s -p "Type it again: " phrase_again; echo
[[ -n "${phrase//[[:space:]]/}" ]] || fail "The phrase cannot be empty."
[[ "$phrase" == "$phrase_again" ]] || fail "The phrases did not match."

phrase_hash="$(hash_phrase "$phrase")"

umask 077
cat > "$ENV_FILE" <<EOF
VITE_SUPABASE_URL=$url
VITE_SUPABASE_ANON_KEY=$key
VITE_VAULT_PHRASE_HASH=$phrase_hash
EOF
echo
bold "Wrote $ENV_FILE (only readable by you; never commit it)."

if command -v docker >/dev/null 2>&1; then
  read -r -p "Build and start the vault in Docker now? [Y/n] " start
  if [[ ! "$start" =~ ^[Nn]$ ]]; then
    docker compose up -d --build
    echo
    bold "The vault is running at http://127.0.0.1:5173"
    echo "In Chrome or Edge, use the install icon in the address bar to add it as an app."
  fi
else
  echo "Docker was not found. Install Docker Desktop, then run: docker compose up -d --build"
fi
