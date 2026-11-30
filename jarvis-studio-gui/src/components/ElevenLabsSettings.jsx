import { useCallback, useEffect, useState } from "react";
import { loadElevenLabsCatalog } from "../brain/cloudTts";
import { Field } from "./Sheet";

export default function ElevenLabsSettings({ profile, onChange }) {
  const [models, setModels] = useState([]);
  const [voiceName, setVoiceName] = useState("");
  const [voiceSelection, setVoiceSelection] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Checking cloud connection…");

  const loadModels = useCallback(async () => {
    if (!profile.cloudBaseUrl) {
      setStatus("Cloud service URL is not configured.");
      return;
    }
    setBusy(true);
    try {
      const catalog = await loadElevenLabsCatalog(profile.cloudBaseUrl);
      if (!catalog.voiceConfigured) {
        setStatus("No voice is available in the ElevenLabs account yet.");
        setModels([]);
        setVoiceName("");
        setVoiceSelection("");
        return;
      }
      setModels(catalog.models);
      setVoiceName(catalog.voiceName);
      setVoiceSelection(catalog.voiceSelection);
      const selected = catalog.models.some((item) => item.modelId === profile.cloudModelId)
        ? profile.cloudModelId
        : catalog.models[0]?.modelId || "";
      if (selected) onChange({ cloudModelId: selected });
      setStatus(catalog.models.length
        ? `Connected · ${catalog.models.length} models · voice: ${catalog.voiceName}`
        : "Connected, but no text-to-speech models are available.");
    } catch (error) {
      setStatus(error?.message || "Could not load ElevenLabs models.");
    } finally {
      setBusy(false);
    }
  }, [profile.cloudBaseUrl, profile.cloudModelId, onChange]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadModels(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadModels]);

  return (
    <div className="sp-field">
      <div className="sp-desc" role="status">{status}</div>
      <button type="button" className="sp-btn sp-btn--quiet" disabled={busy} onClick={() => void loadModels()}>
        {busy ? "Connecting…" : "Refresh cloud settings"}
      </button>
      {models.length > 0 && (
        <Field label="ElevenLabs model">
          <select className="sp-input" value={profile.cloudModelId} onChange={(event) => onChange({ cloudModelId: event.target.value })}>
            {models.map((model) => <option key={model.modelId} value={model.modelId}>{model.name} · {model.modelId}</option>)}
          </select>
        </Field>
      )}
      {voiceName && (
        <div className="sp-desc">
          Burmese voice is selected automatically by the cloud service: {voiceName}
          {voiceSelection === "first_available_fallback" ? " (account default fallback)" : ""}
        </div>
      )}
      <div className="sp-desc">
        No Voice ID, Proxy Token, or ElevenLabs API key is needed in the app. Cloud credentials stay on the server.
      </div>
    </div>
  );
}
