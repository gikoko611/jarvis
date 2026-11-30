import { describe, expect, it } from "vitest";
import { normalizeTts, TTS_OPTIONS, MOBILE_TTS_OPTIONS } from "./ttsOptions";

describe("free-edition TTS options", () => {
  it("offers only free or no-cost local/online choices", () => {
    expect(TTS_OPTIONS.map((option) => option.value)).toEqual([
      "piper",
      "edge-tts",
      "pyttsx3",
      "elevenlabs",
      "off",
    ]);
  });

  it("offers Android system voice and optional cloud TTS on mobile", () => {
    expect(MOBILE_TTS_OPTIONS.map((option) => option.value)).toEqual(["native", "elevenlabs", "off"]);
    expect(normalizeTts("native")).toBe("native");
  });

  it("keeps supported saved choices", () => {
    expect(normalizeTts("piper")).toBe("piper");
    expect(normalizeTts("edge-tts")).toBe("edge-tts");
    expect(normalizeTts("pyttsx3")).toBe("pyttsx3");
    expect(normalizeTts("elevenlabs")).toBe("elevenlabs");
    expect(normalizeTts("off")).toBe("off");
  });

  it("moves legacy paid cloud choices to Piper", () => {
    expect(normalizeTts("chirp")).toBe("piper");
  });

  it("defaults unknown or missing values to Piper", () => {
    expect(normalizeTts(undefined)).toBe("piper");
    expect(normalizeTts("unknown")).toBe("piper");
  });
});
