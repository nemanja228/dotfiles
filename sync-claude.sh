#!/usr/bin/env sh
# Stopgap: one-way sync of customized ~/.claude files into this repo's dot_claude/.
# Temporary — delete once chezmoi manages these dotfiles.
#
# Copies only an explicit whitelist (FILES + DIRS) so new secrets/caches in ~/.claude
# can never leak into the repo. One-way only: never writes back to ~/.claude, and the
# rm -rf below only ever targets paths under the script-owned dot_claude/.
set -eu

SRC="$HOME/.claude"
DEST="$(cd "$(dirname "$0")" && pwd)/dot_claude"

# Top-level customization files.
FILES="CLAUDE.md engineering-practices.md statusline.sh settings.json keybindings.json"

# Fully user-owned directories, mirrored whole (new files inside picked up automatically).
DIRS="hooks skills agents commands"

for f in $FILES; do
  if [ -f "$SRC/$f" ]; then
    cp "$SRC/$f" "$DEST/$f"
    echo "synced  $f"
  else
    echo "skip    $f (absent)" >&2
  fi
done

# Entries inside a mirrored directory that are not user-authored and never go into the repo:
# skills/synced is what the Claude app downloads from an account, skills/.trash is its bin.
excluded() { # $1 = directory, $2 = entry name
  case "$1/$2" in
    skills/synced|skills/.trash) return 0 ;;
  esac
  return 1
}

for d in $DIRS; do
  # A directory holding only excluded entries counts as empty, so the repo's copy is kept.
  found=0
  if [ -d "$SRC/$d" ]; then
    for e in "$SRC/$d"/* "$SRC/$d"/.[!.]*; do
      [ -e "$e" ] || continue
      if excluded "$d" "$(basename "$e")"; then continue; fi
      if [ "$found" -eq 0 ]; then
        rm -rf "$DEST/$d"
        mkdir -p "$DEST/$d"
        found=1
      fi
      cp -r "$e" "$DEST/$d/"
    done
  fi
  if [ "$found" -eq 1 ]; then
    echo "synced  $d/ (dir)"
  else
    echo "skip    $d/ (absent or empty)" >&2
  fi
done

echo "Done. Review 'git status' / 'git diff' before committing."
