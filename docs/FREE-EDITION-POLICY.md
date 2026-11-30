# Free-edition policy

G.I JARVIS should remain ad-free and should not introduce an in-app paid tier, subscription, purchase flow, or feature paywall.

## Audit performed on the V2 branch

- The frontend dependency manifest has no advertising SDK, ad network, or in-app purchase/billing package.
- The Android app manifest has no advertising ID permission or advertising component.
- The Android Gradle dependency declarations have no Play Billing or advertising SDK.
- No in-app subscription, purchase, or paywall flow was found in the inspected app settings and manifests.
- ElevenLabs is now an optional bring-your-own-account cloud TTS provider. Its API key must remain on the authenticated cloud proxy, never in the APK.
- Free/local choices remain available. ElevenLabs usage can consume the user's own paid or free-tier provider quota; JARVIS does not subsidize or promise unlimited ElevenLabs usage.
- The cloud proxy and remote update boundary are documented in [CLOUD-TTS-AND-REMOTE-UPDATES.md](./CLOUD-TTS-AND-REMOTE-UPDATES.md).

## Important distinction: external provider charges

JARVIS itself does not sell an app subscription. Users can still configure third-party AI/API providers with their own credentials. Some external providers or APIs (for example, cloud inference, speech, or maps services) may charge the account owner according to that provider's pricing, even though JARVIS does not charge for the feature. The UI and documentation must state this clearly and must not describe a third-party paid API as "free" unless its current provider terms confirm that.

## Ongoing acceptance checks

- [ ] Keep ad SDKs, ad identifiers, ad placements and tracking-based ad modules out of Android and desktop builds.
- [ ] Keep Play Billing, in-app purchases, subscription checks, premium entitlements and feature paywalls out of the app.
- [ ] Keep free/local alternatives available where practical.
- [ ] Label third-party API usage as potentially billable and let users choose whether to configure it.
- [ ] Run dependency and manifest checks before each release.
