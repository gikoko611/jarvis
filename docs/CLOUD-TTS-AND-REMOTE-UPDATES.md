# G.I JARVIS Cloud TTS and remote update architecture

## What changes without installing a new APK

- Changing `ELEVENLABS_API_KEY` in the cloud service environment changes the credential used by the proxy after Render applies the environment update and the service restarts/redeploys.
- Changing the selected ElevenLabs voice/model in the app changes saved settings only.
- Updating the proxy implementation on the linked Git branch deploys the cloud service; the installed APK can continue using the same HTTPS API contract.
- Remote configuration and provider catalog responses are delivered by the cloud service. Do not place provider API keys in the APK, JavaScript bundle, Git repository, or public configuration.

## What still requires an APK update

Changes to Android Kotlin/Rust plugins, permissions, native libraries, app identity, or bundled frontend code require a new signed APK. The existing native updater checks the repository's GitHub Releases, verifies APK size, SHA-256, package identity, version code, minimum Android version, and signing certificate, then asks Android to install the update. The user must approve Android's installer; silent installation is not supported on an ordinary non-rooted phone.

The updater endpoints and release metadata builder must point to this fork: `gikoko611/jarvis`. A commit to the branch alone is not an APK release; publish a correctly versioned signed GitHub Release for the updater to find.

## ElevenLabs proxy

The Node service in `services/elevenlabs-proxy` keeps the ElevenLabs API key server-side and exposes:
- `GET /health` — non-secret service readiness flags.
- `GET /v1/config` — enabled provider and request limits (proxy-token protected).
- `GET /v1/elevenlabs/models` — authenticated TTS model catalog.
- `POST /v1/elevenlabs/text-to-speech` — authenticated audio generation using the server-selected default voice.

The proxy requires two server environment variables:
- `ELEVENLABS_API_KEY`: the user's ElevenLabs API key.
- `ELEVENLABS_VOICE_ID`: the default Burmese voice ID selected by the account owner; it is never exposed as an app control.
- `JARVIS_PROXY_TOKEN`: a separate access token generated for the app-to-proxy connection.

The GitHub Actions repository secret `ELEVENLABS_API_KEY` is not automatically visible to Render. When creating the Render service, set the same key in that service's Environment settings. The Blueprint generates `JARVIS_PROXY_TOKEN`; copy that value into the Android app's Voice Settings, where it is stored using the existing Android secure credential bridge. Never use the ElevenLabs API key as the proxy token.

The proxy enforces bearer authentication, a per-IP request limit, a maximum text length, a TTS model allowlist discovered from ElevenLabs, and generic upstream error messages that do not disclose credentials. The rate limiter is in-memory and is a baseline safeguard, not a substitute for monitoring or stronger abuse controls for a public multi-user service.

## Deployment

The root `render.yaml` defines one free-plan Node web service in Singapore with automatic deploys from the linked branch. Blueprint creation/deployment is a separate account action; no Render resource is created merely by committing this file. After deploying, add `ELEVENLABS_API_KEY` in Render Environment and apply the change with a deploy. Render environment changes only become active after the selected save/deploy operation completes.

## Device and release caveats

- The app's proxy URL and access token must be configured once in Android Voice Settings.
- The Android app CSP permits HTTPS connections to Render's `onrender.com` service hostnames.
- The current production release workflow and release-manifest generator still need an ARMv7 release lane before the updater can distribute a Redmi 9A-compatible `armeabi-v7a` release. Do not install an ARM64-only release on the 32-bit Redmi 9A.
- CI and a real Redmi 9A end-to-end TTS test are still required before calling the feature production-ready.
