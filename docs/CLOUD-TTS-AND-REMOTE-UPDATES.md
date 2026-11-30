# G.I JARVIS Cloud TTS and remote update architecture

## What changes without installing a new APK

- Changing `ELEVENLABS_API_KEY` in the cloud service environment changes the credential used by the proxy after Render applies the environment update and the service restarts/redeploys.
- Changing the selected ElevenLabs model in the app changes saved settings only.
- Updating the proxy implementation on the linked Git branch deploys the cloud service; the installed APK can continue using the same HTTPS API contract.
- Remote configuration and provider catalog responses are delivered by the cloud service. Do not place provider API keys in the APK, JavaScript bundle, Git repository, or public configuration.

## What still requires an APK update

Changes to Android Kotlin/Rust plugins, permissions, native libraries, app identity, or bundled frontend code require a new signed APK. The existing native updater checks the repository's GitHub Releases, verifies APK size, SHA-256, package identity, version code, minimum Android version, and signing certificate, then asks Android to install the update. The user must approve Android's installer; silent installation is not supported on an ordinary non-rooted phone.

The updater endpoints and release metadata builder must point to this fork: `gikoko611/jarvis`. A commit to the branch alone is not an APK release; publish a correctly versioned signed GitHub Release for the updater to find.

## ElevenLabs proxy

The Node service in `services/elevenlabs-proxy` keeps the ElevenLabs API key server-side and exposes:
- `GET /health` — non-secret service readiness flags.
- `GET /v1/config` — enabled provider, automatically selected voice status/name, and request limits.
- `GET /v1/elevenlabs/models` — available TTS model catalog.
- `POST /v1/elevenlabs/text-to-speech` — audio generation using the server-selected account voice.

The only required server environment variable is:
- `ELEVENLABS_API_KEY`: the user's ElevenLabs API key.

The server first prefers a voice whose verified-language metadata identifies Burmese/Myanmar. If none is tagged that way, it falls back to the first voice available in the account. The fallback is surfaced in app Settings and must be tested for Burmese pronunciation. An optional `ELEVENLABS_VOICE_ID` environment variable can override automatic selection, but it is not required.

The GitHub Actions repository secret `ELEVENLABS_API_KEY` is not automatically visible to Render. Set the same key in the Render service's Environment settings. The app does not need a Voice ID or proxy token.

The proxy is intentionally unauthenticated for this single-user setup, with a per-IP in-memory request limit, a maximum text length, a TTS model allowlist discovered from ElevenLabs, and generic upstream error messages that do not disclose credentials. Because the endpoint is public, anyone who discovers its URL can attempt to use the account quota; the rate limit is a basic safeguard, not strong access control.

## Deployment

The root `render.yaml` defines one free-plan Node web service in Singapore with automatic deploys from the linked branch. Blueprint creation/deployment is a separate account action; no Render resource is created merely by committing this file. After deploying, add `ELEVENLABS_API_KEY` in Render Environment and apply the change with a deploy. Render environment changes only become active after the selected save/deploy operation completes.

## Device and release caveats

- The app connects to the cloud service URL configured in its TTS profile.
- The Android app CSP permits HTTPS connections to Render's `onrender.com` service hostnames.
- The Redmi 9A uses a 32-bit ARMv7 Android userspace. Do not install an ARM64-only APK.
- CI, an ARMv7 APK build, and a real Redmi 9A end-to-end test are still required before calling the feature production-ready.
