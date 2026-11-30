let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let stopActivePlayback: (() => void) | null = null;

export type CloudModel = { modelId: string; name: string; languages?: string[] };

function apiRoot(value: string): string {
  const url = new URL(value.trim());
  if (url.protocol !== "https:") throw new Error("Cloud TTS URL must use HTTPS.");
  return url.toString().replace(/\/+$/, "");
}

async function publicJson<T>(baseUrl: string, path: string): Promise<T> {
  const response = await fetch(`${apiRoot(baseUrl)}${path}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Cloud service returned HTTP ${response.status}.`);
  return response.json() as Promise<T>;
}

export async function loadElevenLabsCatalog(baseUrl: string): Promise<{
  models: CloudModel[];
  voiceConfigured: boolean;
  voiceName: string;
  voiceSelection: string;
}> {
  const [config, modelData] = await Promise.all([
    publicJson<{
      elevenLabs?: { voiceConfigured?: boolean; voiceName?: string; voiceSelection?: string };
    }>(baseUrl, "/v1/config"),
    publicJson<{ models?: CloudModel[] }>(baseUrl, "/v1/elevenlabs/models"),
  ]);
  return {
    models: modelData.models || [],
    voiceConfigured: Boolean(config.elevenLabs?.voiceConfigured),
    voiceName: config.elevenLabs?.voiceName || "",
    voiceSelection: config.elevenLabs?.voiceSelection || "",
  };
}

export async function speakWithElevenLabs(
  text: string,
  profile: { cloudBaseUrl: string; cloudModelId: string },
): Promise<void> {
  if (!profile.cloudBaseUrl || !profile.cloudModelId) {
    throw new Error("Choose a Cloud URL and ElevenLabs model in Voice Settings.");
  }
  const response = await fetch(
    `${apiRoot(profile.cloudBaseUrl)}/v1/elevenlabs/text-to-speech`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, modelId: profile.cloudModelId }),
    },
  );
  if (!response.ok) throw new Error(`ElevenLabs speech request failed (HTTP ${response.status}).`);
  const blob = await response.blob();
  stopElevenLabsAudio();
  activeObjectUrl = URL.createObjectURL(blob);
  activeAudio = new Audio(activeObjectUrl);
  await new Promise<void>((resolve, reject) => {
    const audio = activeAudio!;
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      stopActivePlayback = null;
      clearActiveAudio();
      if (error) reject(error);
      else resolve();
    };
    stopActivePlayback = () => finish();
    audio.onended = () => finish();
    audio.onerror = () => finish(new Error("Could not play ElevenLabs audio on this device."));
    audio.play().catch((error) => finish(error instanceof Error ? error : new Error(String(error))));
  });
}

function clearActiveAudio(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.removeAttribute("src");
    activeAudio.load();
    activeAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

export function stopElevenLabsAudio(): void {
  if (stopActivePlayback) {
    const stop = stopActivePlayback;
    stopActivePlayback = null;
    stop();
  } else {
    clearActiveAudio();
  }
}
