/**
 * Text-to-speech engines exposed by the free edition.
 *
 * Cloud ElevenLabs is optional and uses the user's own account through the
 * authenticated G.I JARVIS proxy. All other engines remain available as before.
 */
export const TTS_OPTIONS = [
  { value: "piper", label: "Piper — offline neural voice, free", short: "Piper" },
  { value: "edge-tts", label: "Edge TTS — online", short: "Edge TTS" },
  { value: "pyttsx3", label: "pyttsx3 — offline, robotic", short: "pyttsx3" },
  { value: "elevenlabs", label: "ElevenLabs — Burmese cloud voice", short: "ElevenLabs" },
  { value: "off", label: "Off", short: "Off" },
] as const;

export const MOBILE_TTS_OPTIONS = [
  { value: "native", label: "Android System TTS", short: "System TTS" },
  { value: "elevenlabs", label: "ElevenLabs — Burmese cloud voice", short: "ElevenLabs" },
  { value: "off", label: "Off", short: "Off" },
] as const;

export type TtsOption = (typeof TTS_OPTIONS)[number]["value"] | (typeof MOBILE_TTS_OPTIONS)[number]["value"];

export function normalizeTts(value: unknown): TtsOption {
  return [...TTS_OPTIONS, ...MOBILE_TTS_OPTIONS].some((option) => option.value === value)
    ? (value as TtsOption)
    : "piper";
}
