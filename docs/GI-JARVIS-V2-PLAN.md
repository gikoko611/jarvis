# G.I JARVIS V2 — implementation plan

This branch is the Redmi 9A-focused V2 workstream. It preserves `main` and records the verified starting point before native changes are layered in.

## Confirmed product decisions

- UI and assistant language: Burmese + English.
- Visual direction: Iron Man Red Gold HUD (red reactor accents, metallic gold telemetry, dark graphite surfaces).
- Autonomy: the model may select and run only tools the user has enabled. Destructive actions, external messages/payments, permission changes, and arbitrary shell execution require an explicit confirmation.
- Target device: Xiaomi Redmi 9A, Android 10, 32-bit Android userspace (`armeabi-v7a` / Termux `arm`).
- Integrations: custom OpenAI-compatible API, Android app automation, Termux, Tasker, Burmese speech input/output.
- Product policy: ad-free, no in-app subscription or paid feature gate; free/local alternatives first. Third-party API providers may still charge their own account fees. See [`FREE-EDITION-POLICY.md`](./FREE-EDITION-POLICY.md).

## Verified baseline

- The app already has a React/Tauri UI, a TypeScript agent/tool loop, Android Kotlin phone plugin, Accessibility-based screen observation/actions, Android Keystore-backed secret storage, and several fixed OpenAI-compatible providers.
- The existing generic OpenAI-compatible client is currently preset-based (Groq, OpenRouter, Mistral, NVIDIA); arbitrary custom Base URL + model configuration is not yet exposed.
- The existing manual APK workflow builds `aarch64` only. The current Android Gradle configuration does not declare an `armeabi-v7a` ABI filter, so a successful ARMv7 build is not yet established.
- The repository's existing Android automation is permission-based. Android/MIUI will still block certain protected settings and app operations.
- There is no verified native Termux/Tasker command bridge in the baseline. This branch starts with a deliberately allowlisted Termux:Tasker integration rather than unsafe unrestricted shell execution.

## Delivery sequence

### V2.1 — compatibility and safe integration foundation
- Add a manual ARMv7 debug APK build path while retaining the ARM64 option.
- Add a Termux:Tasker allowlist example with fixed commands and documented setup.
- Keep all new work on this feature branch; do not replace release signing or the existing ARM64 release path.

### V2.2 — custom API provider
- Add configurable provider label, Base URL, API key, model ID, optional Models URL, and a connection test.
- Support OpenAI-compatible Chat Completions first; clearly report incompatible endpoints instead of silently guessing.
- Store API keys through the existing Android Keystore secret bridge. Never log or commit credentials.

### V2.3 — Android / Termux / Tasker bridge
- Add an explicit native bridge command and Tasker hand-off using Android intents or the supported Termux:Tasker integration.
- Use a capability allowlist, per-action timeout, structured result, audit log, cancellation, and user confirmation for high-risk operations.
- Never execute model-produced shell strings directly. Map approved tool IDs to known scripts.

Implementation note: the original phone plugin already exposes app launch, Accessibility-driven phone tasks, notification access, user-granted folder access, and a fixed set of direct device actions. These are additive capabilities to preserve, not replacements. Android 10/API 29 cannot use the current screenshot command, which is gated to API 30+. The detailed source-level capability inventory, limitations, consent rules, and Redmi 9A acceptance checklist are in [`ANDROID-APP-INTEGRATION.md`](./ANDROID-APP-INTEGRATION.md).

### V2.4 — Burmese localization and voice
- Add a language selector and Burmese/English UI resources.
- Translate tool names, permission explanations, confirmation prompts, errors, and onboarding—not only the home screen.
- Test Unicode rendering, speech recognition locale availability, and installed Android TTS voices. Burmese voice output depends on the device's TTS engine or a configured cloud voice.

### V2.5 — Red Gold HUD and device validation
- Add a selectable Red Gold Iron Man preset without removing the existing theme.
- Run JS tests, Kotlin unit tests, ARMv7 build, and real-device acceptance tests on the Redmi 9A.
- Publish an APK only after ABI inspection confirms `armeabi-v7a` and installation/runtime checks pass.

## Redmi 9A constraints

- Android 10 / API 29, 32-bit app process. The CPU's ARMv8 instruction set does not make a 64-bit APK installable in a 32-bit Android userspace.
- No root is assumed. Termux remains a separate sandboxed app; access is through user-approved Termux:Tasker scripts.
- MIUI background restrictions, battery optimization, and protected Android settings may require manual setup.
- Keep memory and storage use modest; the phone has limited RAM and free storage.

## Acceptance gates

1. ARMv7 APK builds and its APK contains `lib/armeabi-v7a` native libraries; no ARM64-only artifact is labelled compatible.
2. Custom API key never appears in logs, repository files, or build artifacts.
3. Termux actions can invoke only documented allowlisted scripts; unknown action IDs fail closed.
4. High-risk actions require a visible confirmation and can be stopped.
5. Burmese text renders correctly in chat, settings, confirmations, and notifications.
6. No feature is described as device-tested until it has passed on the Redmi 9A itself.


## Advanced TTS and cloud updates

The local speech profile remains available, and an optional ElevenLabs provider now routes through a server-side proxy so the provider API key is not embedded in the APK. See [Advanced TTS Module](ADVANCED-TTS-MODULE.md) and [Cloud TTS and Remote Updates](CLOUD-TTS-AND-REMOTE-UPDATES.md). The existing GitHub Release updater is being aligned to this fork. Native Android changes still require a signed APK update; cloud environment/config changes do not.
