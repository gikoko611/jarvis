# Advanced TTS Module

G.I JARVIS keeps speech output as an isolated module. The module builds on the existing Android `TextToSpeech` integration; it does not replace the phone's native speech engine or remove the existing wake-word/STT pipeline.

## Free-first architecture

- Optional cloud provider: ElevenLabs, selected explicitly by the user and routed through the G.I JARVIS Cloud Proxy. The ElevenLabs API key remains server-side. Provider usage is charged or quota-limited according to the user's ElevenLabs account.
- Android: native system TextToSpeech; no JARVIS subscription or paid cloud TTS requirement.
- Desktop/browser: existing Web Speech synthesis path.
- The existing free-edition engine selector remains available. ElevenLabs is opt-in; selecting it does not silently switch other users to a paid service.

## Profile controls

- ElevenLabs app controls: provider selection and TTS model selection only.
- The cloud service automatically selects an account voice, preferring voice metadata that identifies Burmese/Myanmar. If the account has no Burmese-tagged voice, it falls back to the first available account voice and shows that fallback in Settings; actual Burmese pronunciation must be tested.
- No Voice ID, proxy token, or ElevenLabs API key is entered in the app.
- Native Android TTS retains its language/locale, rate, pitch, and optional installed voice controls.
- Preview applies the current profile immediately and stores it in local WebView storage; Save also persists the profile.

## Compatibility notes

- Burmese speech from Android's native TTS is conditional on the installed engine and Burmese voice data.
- Cloud ElevenLabs output depends on the selected account voice and model supporting Burmese adequately.
- Rate/pitch controls apply to the native TTS path. Cloud voice settings are controlled by the proxy.
- The selected ElevenLabs model and cloud URL are stored in the app profile. Provider API credentials remain server-side.
- See [Cloud TTS and Remote Updates](CLOUD-TTS-AND-REMOTE-UPDATES.md) for server deployment and update behavior.

## Validation still required

- Run frontend typecheck and Vitest.
- Compile the Android Kotlin plugin and Rust Tauri plugin.
- Build the experimental ARMv7 APK and inspect its ABI.
- Install and test on the Redmi 9A, including Burmese playback, Preview, long speech, and Stop.
