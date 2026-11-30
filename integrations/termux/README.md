# Termux + Tasker integration (V2 foundation)

This folder contains the first safe integration contract for G.I JARVIS V2 on Android.

## Why Termux:Tasker

Termux is a separate Android application and runs under its own Android sandbox. A normal app cannot silently execute arbitrary commands inside it. The supported hand-off is a user-installed Tasker + Termux:Tasker setup, with the user granting the required Android permissions.

## Install the allowlist

1. Install Termux and the Termux:Tasker add-on from a trusted, compatible source. Install Tasker if you want voice/task automation.
2. Open Termux once and run:

   ```sh
   mkdir -p ~/.termux/tasker
   ```

3. Copy `gijarvis-allowlist.sh` into `~/.termux/tasker/`, then run:

   ```sh
   chmod 700 ~/.termux/tasker/gijarvis-allowlist.sh
   ```

4. In Tasker, create a task with **Plugin → Termux:Tasker**. Set the executable to:

   ```text
   ~/.termux/tasker/gijarvis-allowlist.sh
   ```

   Set its arguments to exactly one allowed action ID, such as `python-version`.

5. Test each action manually before connecting any assistant automation.

## Allowed action IDs

| ID | Fixed operation |
|---|---|
| `help` | Show the allowlist |
| `python-version` | Print the installed Python version |
| `node-version` | Print the installed Node.js version |
| `git-status` | Read status of `$HOME/gijarvis-workspace` only |
| `disk-usage` | Show filesystem usage for the Termux home filesystem |

Unknown IDs exit with code 64. The script does not accept a command string, path, URL, or arbitrary shell fragment from the caller.

## Security rules for the future native bridge

- The model may choose only a registered action ID; it must never supply shell source.
- High-risk actions (delete, install/uninstall, network changes, package upgrades, sending messages, credential access) require a separate user confirmation and are not in this starter allowlist.
- Return exit code, bounded stdout/stderr, elapsed time, and action ID. Redact secrets.
- Enforce timeouts and cancellation. Do not retry non-idempotent actions automatically.
- Keep an audit record visible to the user.

## Current status

This is a working allowlist script and Tasker setup guide. It is **not yet a direct in-app JARVIS → Termux bridge**. The native Tauri/Kotlin/Rust command path and UI controls are a later V2 milestone; no unsupported capability is implied.
