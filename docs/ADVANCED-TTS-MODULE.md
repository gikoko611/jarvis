# Advanced TTS Module

G.I JARVIS keeps speech output as an isolated module. The module builds on the existing Android `TextToSpeech` integration; it does not replace the phone's native speech engine or remove the existing wake-word/STT pipeline.

## Free-first architecture

- Optional cloud provider: ElevenLabs, selected explicitly by the user and routed through the G.I JARVIS Cloud Proxy. The ElevenLabs API key remains server-side; the Android app stores only the separate proxy access token in Android secure storage. Provider usage is charged or quota-limited according to the user's ElevenLabs account.

- Android: native system TextToSpeech; no JARVIS subscription or paid cloud TTS requirement.
- Desktop/browser: existing Web Speech synthesis path.
- The existing free-edition engine selector remains available. ElevenLabs is opt-in; selecting it does not silently switch other users to a paid service.

## Profile controls

- ElevenLabs app controls: provider selection and TTS model selection only. The Burmese voice ID is configured on the cloud service, not in the app.
- The cloud proxy access token is paired once and stored through Android secure credential storage. It is not the ElevenLabs provider API key.
- Native Android TTS retains its language/locale, rate, pitch, and optional installed voice controls.
- Preview applies the current profile immediately and stores it in local WebView storage; Save also persists the profile.

## Compatibility notes

- Burmese speech is conditional on the Android TTS engine and Burmese voice data being installed. Selecting `my-MM` does not download or synthesize a missing Burmese voice.
- On Android, actual voice availability is determined by the installed system TTS engine (for example, Google Speech Services). The app does not claim every device has every locale.
- Rate/pitch are applied at utterance time. Existing native speaking completion polling and Stop behavior remain in place.
- The selected ElevenLabs model and cloud URL are stored in the app profile. The proxy access token is stored through Android secure credential storage; the ElevenLabs API key and default voice ID remain server-side.
- See [Cloud TTS and Remote Updates](CLOUD-TTS-AND-REMOTE-UPDATES.md) for server deployment and update behavior.

## Validation still required

- Run frontend typecheck and Vitest.
- Compile the Android Kotlin plugin and Rust Tauri plugin.
- Build the experimental ARMv7 APK and inspect its ABI.
- Install and test on the Redmi 9A, including Burmese voice availability, Preview, long speech, and Stop.
