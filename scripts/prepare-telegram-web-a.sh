#!/usr/bin/env bash
set -euo pipefail

readonly REPO_URL="https://github.com/Ajaxy/telegram-tt.git"
readonly PINNED_COMMIT="ebbfd41d2f0836ab7667e011b20dcf4677ccf523"
readonly SOURCE_DIR="${1:-vendor/telegram-web-a}"

if ! command -v git >/dev/null 2>&1; then
  echo "git is required to prepare Telegram Web A source." >&2
  exit 1
fi

mkdir -p "$(dirname "$SOURCE_DIR")"
if [ ! -d "$SOURCE_DIR/.git" ]; then
  rmdir "$SOURCE_DIR" 2>/dev/null || true
  git clone --filter=blob:none --no-checkout --depth 1 "$REPO_URL" "$SOURCE_DIR"
fi

git -C "$SOURCE_DIR" remote set-url origin "$REPO_URL"
git -C "$SOURCE_DIR" fetch --filter=blob:none --depth 1 origin "$PINNED_COMMIT"
git -C "$SOURCE_DIR" sparse-checkout init --cone
git -C "$SOURCE_DIR" sparse-checkout set src public plugins patches dev docs deploy
git -C "$SOURCE_DIR" checkout --detach "$PINNED_COMMIT"

ACTUAL_COMMIT="$(git -C "$SOURCE_DIR" rev-parse HEAD)"
if [ "$ACTUAL_COMMIT" != "$PINNED_COMMIT" ]; then
  echo "Telegram Web A commit mismatch: $ACTUAL_COMMIT" >&2
  exit 1
fi

node - "$SOURCE_DIR" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const root = process.argv[2];
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (pkg.version !== '13.0.7') {
  throw new Error(`Unexpected Telegram Web A package version: ${pkg.version}`);
}
if (pkg.license !== 'GPL-3.0-or-later') {
  throw new Error(`Unexpected Telegram Web A license: ${pkg.license}`);
}
if (!fs.existsSync(path.join(root, 'LICENSE'))) throw new Error('Upstream LICENSE file is missing.');
console.log(`Prepared Telegram Web A ${pkg.version} at ${process.env.TELEGRAM_WEB_A_COMMIT || 'pinned commit'}.`);
NODE

node scripts/patch-telegram-web-a.mjs "$SOURCE_DIR"
