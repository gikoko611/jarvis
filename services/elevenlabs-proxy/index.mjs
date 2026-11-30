import http from "node:http";

const MAX_BODY = 24 * 1024;
const MAX_TEXT = 5000;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 30;

function json(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": body.length,
    "cache-control": "no-store",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      if (!tooLarge) chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooLarge) {
        reject(Object.assign(new Error("Request body is too large."), { statusCode: 413 }));
        return;
      }
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch { reject(Object.assign(new Error("Expected a JSON request body."), { statusCode: 400 })); }
    });
    req.on("error", reject);
  });
}

function clientIp(req) {
  // Trust the direct peer by default; do not trust arbitrary X-Forwarded-For chains.
  return req.socket.remoteAddress || "unknown";
}

export function createApp({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const buckets = new Map();
  let modelCache = { expiresAt: 0, models: [] };
  let voiceCache = { expiresAt: 0, voiceId: "", voiceName: "", selection: "" };

  async function elevenLabs(path, init = {}) {
    const apiKey = env.ELEVENLABS_API_KEY;
    if (!apiKey) throw Object.assign(new Error("ElevenLabs is not configured on the server."), { statusCode: 503 });
    const response = await fetchImpl(`https://api.elevenlabs.io${path}`, {
      ...init,
      headers: {
        "xi-api-key": apiKey,
        accept: init.headers?.accept || "application/json",
        ...init.headers,
      },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      const status = response.status === 429 ? 429 : response.status >= 500 ? 502 : 400;
      throw Object.assign(new Error("ElevenLabs request failed."), { statusCode: status, upstreamStatus: response.status });
    }
    return response;
  }

  async function getVoice() {
    if (voiceCache.expiresAt > Date.now() && voiceCache.voiceId) return voiceCache;
    const configuredVoiceId = String(env.ELEVENLABS_VOICE_ID || "").trim();
    if (configuredVoiceId) {
      voiceCache = { expiresAt: Date.now() + 10 * 60_000, voiceId: configuredVoiceId, voiceName: "Server-configured voice", selection: "environment" };
      return voiceCache;
    }
    const response = await elevenLabs("/v2/voices?page_size=100");
    const payload = await response.json();
    const voices = Array.isArray(payload.voices) ? payload.voices : [];
    const languageMatch = (voice) => {
      const verified = Array.isArray(voice.verified_languages) ? voice.verified_languages : [];
      const metadata = [
        ...verified.flatMap((item) => [item.language, item.language_id, item.locale]),
        voice.labels?.language,
        voice.labels?.locale,
      ].filter(Boolean).join(" ").toLowerCase();
      return /burmese|myanmar|(^|[^a-z])my([^a-z]|$)/i.test(metadata);
    };
    const selected = voices.find(languageMatch) || voices[0];
    if (!selected?.voice_id) {
      throw Object.assign(new Error("No ElevenLabs voice is available on this account."), { statusCode: 503 });
    }
    voiceCache = {
      expiresAt: Date.now() + 10 * 60_000,
      voiceId: selected.voice_id,
      voiceName: String(selected.name || "Account voice"),
      selection: languageMatch(selected) ? "burmese_match" : "first_available_fallback",
    };
    return voiceCache;
  }

  async function getModels() {
    if (modelCache.expiresAt > Date.now()) return modelCache.models;
    const response = await elevenLabs("/v1/models");
    const payload = await response.json();
    const models = (Array.isArray(payload) ? payload : payload.models || [])
      .filter((item) => item && item.can_do_text_to_speech === true && typeof item.model_id === "string")
      .map((item) => ({
        modelId: item.model_id,
        name: typeof item.name === "string" ? item.name : item.model_id,
        languages: Array.isArray(item.languages) ? item.languages.map((language) => language.name).filter(Boolean) : [],
      }));
    modelCache = { expiresAt: Date.now() + 5 * 60_000, models };
    return models;
  }

  return http.createServer(async (req, res) => {
    res.setHeader("access-control-allow-origin", "*");
    res.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
    res.setHeader("access-control-allow-headers", "Content-Type");
    res.setHeader("access-control-max-age", "600");
    if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }

    const url = new URL(req.url || "/", "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") {
      json(res, 200, {
        ok: true,
        service: "gikoko-jarvis-cloud",
        elevenLabsConfigured: Boolean(env.ELEVENLABS_API_KEY),
        accessMode: "public-rate-limited",
      });
      return;
    }

    if (!["GET", "POST"].includes(req.method || "")) {
      json(res, 405, { error: "method_not_allowed" });
      return;
    }

    const now = Date.now();
    const ip = clientIp(req);
    const bucket = buckets.get(ip) || { start: now, count: 0 };
    if (now - bucket.start >= RATE_WINDOW_MS) { bucket.start = now; bucket.count = 0; }
    bucket.count += 1;
    buckets.set(ip, bucket);
    if (bucket.count > RATE_LIMIT) {
      json(res, 429, { error: "rate_limited", retryAfterSeconds: Math.ceil((bucket.start + RATE_WINDOW_MS - now) / 1000) });
      return;
    }
    if (buckets.size > 5000) {
      for (const [key, value] of buckets) if (now - value.start >= RATE_WINDOW_MS) buckets.delete(key);
    }

    try {
      if (req.method === "GET" && url.pathname === "/v1/config") {
        const voice = await getVoice();
        json(res, 200, {
          providers: { elevenLabs: Boolean(env.ELEVENLABS_API_KEY) },
          elevenLabs: { voiceConfigured: Boolean(voice.voiceId), voiceName: voice.voiceName, voiceSelection: voice.selection },
          limits: { maxTextCharacters: MAX_TEXT, requestsPerMinute: RATE_LIMIT },
        });
        return;
      }

      if (req.method === "GET" && url.pathname === "/v1/elevenlabs/voices") {
        const response = await elevenLabs("/v2/voices");
        const payload = await response.json();
        const voices = (payload.voices || []).map((voice) => ({
          voiceId: voice.voice_id,
          name: voice.name,
          category: voice.category || "",
          labels: voice.labels || {},
        })).filter((voice) => typeof voice.voiceId === "string" && typeof voice.name === "string");
        json(res, 200, { voices });
        return;
      }

      if (req.method === "GET" && url.pathname === "/v1/elevenlabs/models") {
        json(res, 200, { models: await getModels() });
        return;
      }

      const ttsMatch = req.method === "POST" && url.pathname === "/v1/elevenlabs/text-to-speech";
      if (ttsMatch) {
        const body = await readBody(req);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          json(res, 400, { error: "invalid_json_body" });
          return;
        }
        const text = typeof body.text === "string" ? body.text.trim() : "";
        const modelId = typeof body.modelId === "string" ? body.modelId : "";
        if (!text || text.length > MAX_TEXT) {
          json(res, 400, { error: "invalid_text", maxCharacters: MAX_TEXT });
          return;
        }
        const models = await getModels();
        if (!models.some((model) => model.modelId === modelId)) {
          json(res, 400, { error: "unsupported_model" });
          return;
        }
        const voice = await getVoice();
        const upstream = await elevenLabs(`/v1/text-to-speech/${encodeURIComponent(voice.voiceId)}?output_format=mp3_44100_128`, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "audio/mpeg" },
          body: JSON.stringify({
            text,
            model_id: modelId,
            voice_settings: {
              stability: Number.isFinite(body.stability) ? Math.min(1, Math.max(0, body.stability)) : 0.5,
              similarity_boost: Number.isFinite(body.similarityBoost) ? Math.min(1, Math.max(0, body.similarityBoost)) : 0.75,
            },
          }),
        });
        const audio = Buffer.from(await upstream.arrayBuffer());
        res.writeHead(200, {
          "content-type": upstream.headers.get("content-type") || "audio/mpeg",
          "content-length": audio.length,
          "cache-control": "no-store",
        });
        res.end(audio);
        return;
      }

      json(res, 404, { error: "not_found" });
    } catch (error) {
      const status = Number.isInteger(error.statusCode) ? error.statusCode : 502;
      json(res, status, {
        error: status === 503 ? "service_not_configured" : status === 429 ? "upstream_rate_limited" : "upstream_error",
        ...(Number.isInteger(error.upstreamStatus) ? { upstreamStatus: error.upstreamStatus } : {}),
      });
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 10000);
  const server = createApp();
  server.listen(port, "0.0.0.0", () => process.stdout.write(`G.I JARVIS Cloud listening on ${port}\n`));
  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
