import { invoke } from "@tauri-apps/api/core";

const SECRET_NAME = "jarvis_cloud_proxy_token";
let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let stopActivePlayback: (() => void) | null = null;

export type CloudVoice = { voiceId: string; name: string; category?: string; labels?: Record<string, string> };
export type CloudModel = { modelId: string; name: string; languages?: string[] };

function apiRoot(value: string): string {
  const url = new URL(value.trim());
  if (url.protocol !== "https:") throw new Error("Cloud TTS URL must use HTTPS.");
  return url.toString().replace(/\/+$/, "");
}

export async function loadCloudProxyToken(): Promise<string> {
  const result = await invoke<{ ok?: boolean; present?: boolean; value?: string }>(
    "plugin:phone|config_secret_get",
    { name: SECRET_NAME },
  );
  return result.ok && result.present ? result.value || "" : "";
}

export async function saveCloudProxyToken(value: string): Promise<void> {
  const token = value.trim();
  if (!token) throw new Error("Enter the Cloud Proxy Access Token.");
  const result = await invoke<{ ok?: boolean; summary?: string }>(
    "plugin:phone|config_secret_set",
    { name: SECRET_NAME, value: token },
  );
  if (!result.ok) throw new Error(result.summary || "Could not store the proxy token securely.");
}

async function authorizedJson<T>(baseUrl: string, token: string, path: string): Promise<T> {
  const response = await fetch(`${apiRoot(baseUrl)}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Cloud service returned HTTP ${response.status}.`);
  return response.json() as Promise<T>;
}

export async function loadElevenLabsCatalog(baseUrl: string, token: string): Promise<{ voices: CloudVoice[]; models: CloudModel[] }> {
  const [voiceData, modelData] = await Promise.all([
    authorizedJson<{ voices?: CloudVoice[] }>(baseUrl, token, "/v1/elevenlabs/voices"),
    authorizedJson<{ models?: CloudModel[] }>(baseUrl, token, "/v1/elevenlabs/models"),
  ]);
  return { voices: voiceData.voices || [], models: modelData.models || [] };
}

export async function speakWithElevenLabs(
  text: string,
  profile: { cloudBaseUrl: string; cloudVoiceId: string; cloudModelId: string },
): Promise<void> {
  const token = await loadCloudProxyToken();
  if (!token) throw new Error("Set the G.I JARVIS Cloud Proxy Access Token in Voice Settings.");
  if (!profile.cloudBaseUrl || !profile.cloudVoiceId || !profile.cloudModelId) {
    throw new Error("Choose a Cloud URL, ElevenLabs voice and model in Voice Settings.");
  }
  const response = await fetch(
    `${apiRoot(profile.cloudBaseUrl)}/v1/elevenlabs/text-to-speech/${encodeURIComponent(profile.cloudVoiceId)}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "audio/mpeg" },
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
