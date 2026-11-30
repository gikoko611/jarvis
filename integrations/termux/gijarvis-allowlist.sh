#!/data/data/com.termux/files/usr/bin/bash
# G.I JARVIS V2 — safe Termux:Tasker allowlist.
# Install at ~/.termux/tasker/gijarvis-allowlist.sh
# Invoke with one documented action ID. Never pass shell text from an AI model.

set -eu

ACTION="${1:-help}"
WORKSPACE="$HOME/gijarvis-workspace"

case "$ACTION" in
  help)
    printf '%s\n' 'Allowed actions:' '  python-version' '  node-version' '  git-status' '  disk-usage'
    ;;
  python-version)
    if command -v python >/dev/null 2>&1; then python --version
    else printf '%s\n' 'Python is not installed'; exit 127; fi
    ;;
  node-version)
    if command -v node >/dev/null 2>&1; then node --version
    else printf '%s\n' 'Node.js is not installed'; exit 127; fi
    ;;
  git-status)
    if [ -d "$WORKSPACE/.git" ]; then
      git -C "$WORKSPACE" status --short --branch
    else
      printf '%s\n' "No Git repository at $WORKSPACE"
      exit 2
    fi
    ;;
  disk-usage)
    df -h "$HOME"
    ;;
  *)
    printf 'Blocked: unknown action ID: %s\n' "$ACTION" >&2
    exit 64
    ;;
esac
