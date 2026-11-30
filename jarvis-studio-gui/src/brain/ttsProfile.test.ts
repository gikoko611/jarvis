import { describe, expect, it } from "vitest";
import { DEFAULT_TTS_PROFILE, normalizeTtsProfile } from "./ttsProfile";

describe("advanced TTS profile", () => {
  it("uses the free native voice defaults", () => {
    expect(normalizeTtsProfile(null)).toEqual(DEFAULT_TTS_PROFILE);
  });

  it("clamps rate and pitch to safe ranges", () => {
    expect(normalizeTtsProfile({ rate: 9, pitch: -2 })).toMatchObject({ rate: 1.5, pitch: 0.5 });
  });

  it("rejects unknown languages and non-string voice names", () => {
    expect(normalizeTtsProfile({ language: "xx-XX", voiceName: 42 })).toMatchObject({
      language: "en-GB",
      voiceName: "",
    });
  });

  it("keeps cloud provider, proxy URL, voice and model selections", () => {
    expect(normalizeTtsProfile({
      provider: "elevenlabs",
      cloudBaseUrl: "https://jarvis-cloud.onrender.com",
      cloudVoiceId: "voice-123",
      cloudModelId: "eleven_multilingual_v2",
    })).toMatchObject({
      provider: "elevenlabs",
      cloudBaseUrl: "https://jarvis-cloud.onrender.com",
      cloudVoiceId: "voice-123",
      cloudModelId: "eleven_multilingual_v2",
    });
  });

  it("keeps supported Burmese language selection", () => {
    expect(normalizeTtsProfile({ language: "my-MM" }).language).toBe("my-MM");
  });
});
