#!/bin/sh
# Runs from nginx's /docker-entrypoint.d/ on every container start.
# Writes the runtime config read by src/api/config.ts from the container environment (.env.local).
set -eu

target=/usr/share/nginx/html/config.js

escape() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

for name in VITE_SUPABASE_URL VITE_SUPABASE_ANON_KEY VITE_VAULT_PHRASE_HASH; do
  eval "value=\${$name:-}"
  if [ -z "$value" ]; then
    echo "40-write-config.sh: warning: $name is not set; run scripts/setup.sh" >&2
  fi
done

cat > "$target" <<EOF
window.__VAULT_CONFIG__ = {
  "VITE_SUPABASE_URL": "$(escape "${VITE_SUPABASE_URL:-}")",
  "VITE_SUPABASE_ANON_KEY": "$(escape "${VITE_SUPABASE_ANON_KEY:-}")",
  "VITE_VAULT_PHRASE_HASH": "$(escape "${VITE_VAULT_PHRASE_HASH:-}")"
};
EOF

echo "40-write-config.sh: wrote $target"
