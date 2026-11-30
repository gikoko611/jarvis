/**
 * Text-to-speech engines exposed by the free edition.
 *
 * Paid cloud engines are intentionally not offered in Settings. Legacy saved
 * values are normalized to Piper so an old paid selection cannot keep running
 * silently after upgrading this UI.
 */
export const TTS_OPTIONS = [
  { value: "piper", label: "Piper — offline neural voice, free", short: "Piper" },
  { value: "edge-tts", label: "Edge TTS — online", short: "Edge TTS" },
  { value: "pyttsx3", label: "pyttsx3 — offline, robotic", short: "pyttsx3" },
  { value: "off", label: "Off", short: "Off" },
] as const;

export type TtsOption = (typeof TTS_OPTIONS)[number]["value"];

export function normalizeTts(value: unknown): TtsOption {
  return TTS_OPTIONS.some((option) => option.value === value)
    ? (value as TtsOption)
    : "piper";
}
