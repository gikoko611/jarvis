export type TtsProfile = {
  language: string;
  rate: number;
  pitch: number;
  voiceName: string;
  provider: string;
  cloudBaseUrl: string;
  cloudVoiceId: string;
  cloudModelId: string;
};

export const DEFAULT_TTS_PROFILE: TtsProfile = {
  language: "en-GB",
  rate: 0.92,
  pitch: 0.86,
  voiceName: "",
  provider: "native",
  cloudBaseUrl: "",
  cloudVoiceId: "",
  cloudModelId: "eleven_multilingual_v2",
};

export const TTS_LANGUAGES = [
  { value: "en-GB", label: "English (UK)" },
  { value: "en-US", label: "English (US)" },
  { value: "my-MM", label: "Burmese (Myanmar) — if installed" },
  { value: "hi-IN", label: "Hindi — if installed" },
  { value: "th-TH", label: "Thai — if installed" },
  { value: "system", label: "System default" },
] as const;

const STORAGE_KEY = "gijarvis.tts.profile.v1";

export function normalizeTtsProfile(value: unknown): TtsProfile {
  const input = value && typeof value === "object" ? (value as Partial<TtsProfile>) : {};
  const rate = Number(input.rate);
  const pitch = Number(input.pitch);
  return {
    language: TTS_LANGUAGES.some((item) => item.value === input.language)
      ? input.language!
      : DEFAULT_TTS_PROFILE.language,
    rate: Number.isFinite(rate) ? Math.min(1.5, Math.max(0.5, rate)) : DEFAULT_TTS_PROFILE.rate,
    pitch: Number.isFinite(pitch) ? Math.min(1.5, Math.max(0.5, pitch)) : DEFAULT_TTS_PROFILE.pitch,
    voiceName: typeof input.voiceName === "string" ? input.voiceName.slice(0, 160) : "",
    provider: ["native", "piper", "edge-tts", "pyttsx3", "off", "elevenlabs"].includes(String(input.provider))
      ? String(input.provider)
      : DEFAULT_TTS_PROFILE.provider,
    cloudBaseUrl: typeof input.cloudBaseUrl === "string" ? input.cloudBaseUrl.slice(0, 300) : "",
    cloudVoiceId: typeof input.cloudVoiceId === "string" ? input.cloudVoiceId.slice(0, 128) : "",
    cloudModelId: typeof input.cloudModelId === "string" ? input.cloudModelId.slice(0, 100) : DEFAULT_TTS_PROFILE.cloudModelId,
  };
}

export function loadTtsProfile(): TtsProfile {
  try {
    return normalizeTtsProfile(JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) || "null"));
  } catch {
    return DEFAULT_TTS_PROFILE;
  }
}

export function saveTtsProfile(value: unknown): TtsProfile {
  const profile = normalizeTtsProfile(value);
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Settings remain usable when storage is unavailable or disabled.
  }
  return profile;
}
