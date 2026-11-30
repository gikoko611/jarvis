import { useEffect, useState } from "react";
import { loadCloudProxyToken, loadElevenLabsCatalog, saveCloudProxyToken } from "../brain/cloudTts";
import { Field } from "./Sheet";

/** Mobile-only credentials and live catalog for the user's authenticated cloud proxy. */
export default function ElevenLabsSettings({ profile, onChange }) {
  const [token, setToken] = useState("");
  const [voices, setVoices] = useState([]);
  const [models, setModels] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Cloud proxy is not connected.");

  useEffect(() => {
    let active = true;
    loadCloudProxyToken()
      .then((value) => { if (active) setToken(value); })
      .catch(() => { if (active) setStatus("Secure credential storage is unavailable on this build."); });
    return () => { active = false; };
  }, []);

  const connect = async () => {
    setBusy(true);
    setStatus("");
    try {
      await saveCloudProxyToken(token);
      const catalog = await loadElevenLabsCatalog(profile.cloudBaseUrl, token.trim());
      setVoices(catalog.voices);
      setModels(catalog.models);
      onChange({
        cloudVoiceId: catalog.voices.some((item) => item.voiceId === profile.cloudVoiceId)
          ? profile.cloudVoiceId : catalog.voices[0]?.voiceId || "",
        cloudModelId: catalog.models.some((item) => item.modelId === profile.cloudModelId)
          ? profile.cloudModelId : catalog.models[0]?.modelId || "",
      });
      setStatus(`Connected · ${catalog.voices.length} voices · ${catalog.models.length} TTS models`);
    } catch (error) {
      setStatus(error?.message || "Could not connect to the cloud TTS service.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sp-field">
      <Field label="G.I JARVIS Cloud API URL">
        <input
          className="sp-input sp-mono"
          value={profile.cloudBaseUrl}
          onChange={(event) => onChange({ cloudBaseUrl: event.target.value })}
          placeholder="https://your-service.onrender.com"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
      </Field>
      <Field label="Cloud Proxy Access Token">
        <input
          className="sp-input sp-mono"
          type="password"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="Paste the JARVIS_PROXY_TOKEN from Render"
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      <button type="button" className="sp-btn" disabled={busy || !token.trim() || !profile.cloudBaseUrl.trim()} onClick={() => void connect()}>
        {busy ? "Connecting…" : "Save securely & load ElevenLabs voices"}
      </button>
      <div className="sp-desc" role="status">{status}</div>
      {voices.length > 0 && (
        <Field label="ElevenLabs voice">
          <select className="sp-input" value={profile.cloudVoiceId} onChange={(event) => onChange({ cloudVoiceId: event.target.value })}>
            {voices.map((voice) => <option key={voice.voiceId} value={voice.voiceId}>{voice.name}{voice.category ? ` · ${voice.category}` : ""}</option>)}
          </select>
        </Field>
      )}
      {models.length > 0 && (
        <Field label="ElevenLabs TTS model">
          <select className="sp-input" value={profile.cloudModelId} onChange={(event) => onChange({ cloudModelId: event.target.value })}>
            {models.map((model) => <option key={model.modelId} value={model.modelId}>{model.name} · {model.modelId}</option>)}
          </select>
        </Field>
      )}
      <div className="sp-desc">
        The ElevenLabs API key stays on the cloud server. Only the separate proxy access token is stored in Android's secure credential storage. Voice generation uses your ElevenLabs account quota.
      </div>
    </div>
  );
}
