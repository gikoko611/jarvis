import { useEffect, useState } from "react";
import { loadCloudProxyToken, loadElevenLabsCatalog, saveCloudProxyToken } from "../brain/cloudTts";
import { Field } from "./Sheet";

/**
 * Android ElevenLabs settings.
 * The user chooses a TTS model only. The voice is selected centrally by the
 * cloud service/account configuration, so voice IDs never need to be exposed
 * as another app setting.
 */
export default function ElevenLabsSettings({ profile, onChange }) {
  const [token, setToken] = useState("");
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
      setModels(catalog.models);
      const selected = catalog.models.some((item) => item.modelId === profile.cloudModelId)
        ? profile.cloudModelId
        : catalog.models[0]?.modelId || "";
      onChange({ cloudModelId: selected });
      setStatus(`Connected · ${catalog.models.length} text-to-speech models`);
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
        {busy ? "Connecting…" : "Save securely & load ElevenLabs models"}
      </button>
      <div className="sp-desc" role="status">{status}</div>
      {models.length > 0 && (
        <Field label="ElevenLabs TTS model">
          <select className="sp-input" value={profile.cloudModelId} onChange={(event) => onChange({ cloudModelId: event.target.value })}>
            {models.map((model) => <option key={model.modelId} value={model.modelId}>{model.name} · {model.modelId}</option>)}
          </select>
        </Field>
      )}
      <div className="sp-desc">
        Choose the ElevenLabs model here. The voice is managed by the cloud service; the ElevenLabs API key stays server-side. Only the separate proxy access token is stored in Android secure credential storage.
      </div>
    </div>
  );
}
