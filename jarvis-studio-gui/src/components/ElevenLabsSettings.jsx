import { useEffect, useState } from "react";
import { loadCloudProxyToken, loadElevenLabsCatalog, saveCloudProxyToken } from "../brain/cloudTts";
import { Field } from "./Sheet";

export default function ElevenLabsSettings({ profile, onChange }) {
  const [token, setToken] = useState("");
  const [editingToken, setEditingToken] = useState(false);
  const [models, setModels] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Checking cloud connection…");

  const loadModels = async (proxyToken) => {
    setBusy(true);
    try {
      const catalog = await loadElevenLabsCatalog(profile.cloudBaseUrl, proxyToken);
      if (!catalog.voiceConfigured) {
        setStatus("Server needs ELEVENLABS_VOICE_ID in its Environment settings.");
        return;
      }
      setModels(catalog.models);
      const selected = catalog.models.some((item) => item.modelId === profile.cloudModelId)
        ? profile.cloudModelId
        : catalog.models[0]?.modelId || "";
      onChange({ cloudModelId: selected });
      setStatus(`Connected · ${catalog.models.length} available TTS models`);
    } catch (error) {
      setStatus(error?.message || "Could not load ElevenLabs models.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    loadCloudProxyToken()
      .then(async (saved) => {
        if (!active) return;
        setToken(saved);
        if (saved) await loadModels(saved);
        else setStatus("Pair the cloud service once to load available models.");
      })
      .catch(() => { if (active) setStatus("Secure credential storage is unavailable."); });
    return () => { active = false; };
  }, []);

  const pair = async () => {
    setBusy(true);
    setStatus("");
    try {
      await saveCloudProxyToken(token);
      await loadModels(token.trim());
      setEditingToken(false);
    } catch (error) {
      setStatus(error?.message || "Could not securely save the cloud access token.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sp-field">
      {(!token || editingToken) && (
        <>
          <Field label="Cloud access token (one-time pairing)">
            <input
              className="sp-input sp-mono"
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Paste JARVIS_PROXY_TOKEN from Render"
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <button type="button" className="sp-btn" disabled={busy || !token.trim()} onClick={() => void pair()}>
            {busy ? "Connecting…" : "Securely pair cloud service"}
          </button>
        </>
      )}
      {token && !editingToken && (
        <div className="sp-desc">
          Cloud proxy paired. ElevenLabs API credentials remain on the server.
          <button type="button" className="sp-btn sp-btn--quiet" onClick={() => setEditingToken(true)}>Change proxy token</button>
        </div>
      )}
      <div className="sp-desc" role="status">{status}</div>
      {models.length > 0 && (
        <Field label="ElevenLabs model">
          <select className="sp-input" value={profile.cloudModelId} onChange={(event) => onChange({ cloudModelId: event.target.value })}>
            {models.map((model) => <option key={model.modelId} value={model.modelId}>{model.name} · {model.modelId}</option>)}
          </select>
        </Field>
      )}
      <div className="sp-desc">
        The app selects only the model. The default Burmese voice is configured server-side and is not exposed as an app setting.
      </div>
    </div>
  );
}
