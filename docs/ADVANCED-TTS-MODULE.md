# Advanced TTS Module

G.I JARVIS keeps speech output as an isolated module. The module builds on the existing Android `TextToSpeech` integration; it does not replace the phone's native speech engine or remove the existing wake-word/STT pipeline.

## Free-first architecture

- Optional cloud provider: ElevenLabs, selected explicitly by the user and routed through the G.I JARVIS Cloud Proxy. The ElevenLabs API key remains server-side; the Android app stores only the separate proxy access token in Android secure storage. Provider usage is charged or quota-limited according to the user's ElevenLabs account.

- Android: native system TextToSpeech; no JARVIS subscription or paid cloud TTS requirement.
- Desktop/browser: existing Web Speech synthesis path.
- The existing free-edition engine selector remains available. ElevenLabs is opt-in; selecting it does not silently switch other users to a paid service.

## Profile controls

- Language/locale: English UK, English US, Burmese Myanmar, Hindi, Thai, or system default.
- Speech rate and pitch: each clamped to 0.5–1.5.
- Optional exact installed voice name. When it is unavailable, the Android engine falls back to its normal language voice selection.
- Preview applies the current profile immediately and stores it in local WebView storage; Save also persists the profile.

## Compatibility notes

- Burmese speech is conditional on the Android TTS engine and Burmese voice data being installed. Selecting `my-MM` does not download or synthesize a missing Burmese voice.
- On Android, actual voice availability is determined by the installed system TTS engine (for example, Google Speech Services). The app does not claim every device has every locale.
- Rate/pitch are applied at utterance time. Existing native speaking completion polling and Stop behavior remain in place.
- Voice/model selections and the proxy URL are stored in the app profile. The proxy access token is stored through Android secure credential storage; the ElevenLabs API key is never sent to the app.
- See [Cloud TTS and Remote Updates](CLOUD-TTS-AND-REMOTE-UPDATES.md) for server deployment and update behavior.

## Validation still required

- Run frontend typecheck and Vitest.
- Compile the Android Kotlin plugin and Rust Tauri plugin.
- Build the experimental ARMv7 APK and inspect its ABI.
- Install and test on the Redmi 9A, including Burmese voice availability, Preview, long speech, and Stop.
