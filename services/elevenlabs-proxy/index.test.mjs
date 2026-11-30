import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./index.mjs";

const token = "test-token-that-is-long-enough";

async function withServer(fn, fetchImpl) {
  const server = createApp({
    env: { ELEVENLABS_API_KEY: "test-elevenlabs-key", JARVIS_PROXY_TOKEN: token },
    fetchImpl,
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { await fn(`http://127.0.0.1:${address.port}`); }
  finally { await new Promise((resolve) => server.close(resolve)); }
}

const auth = { authorization: `Bearer ${token}` };

test("health reports configuration state without exposing secrets", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/health`);
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.elevenLabsConfigured, true);
    assert.equal(data.accessConfigured, true);
    assert.equal(JSON.stringify(data).includes(token), false);
  }, async () => { throw new Error("unexpected upstream request"); });
});

test("protected catalog endpoints reject requests without the proxy token", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/v1/config`);
    assert.equal(response.status, 401);
  }, async () => { throw new Error("unauthorized request reached upstream"); });
});

test("voice and model catalogs are proxied without exposing the ElevenLabs key", async () => {
  await withServer(async (base) => {
    const voices = await fetch(`${base}/v1/elevenlabs/voices`, { headers: auth });
    assert.deepEqual((await voices.json()).voices.map((voice) => voice.voiceId), ["voice-123"]);
    const models = await fetch(`${base}/v1/elevenlabs/models`, { headers: auth });
    assert.deepEqual((await models.json()).models.map((model) => model.modelId), ["eleven_multilingual_v2"]);
  }, async (url, options) => {
    assert.equal(options.headers["xi-api-key"], "test-elevenlabs-key");
    if (url.endsWith("/v2/voices")) return new Response(JSON.stringify({ voices: [{ voice_id: "voice-123", name: "Su", category: "premade" }] }));
    if (url.endsWith("/v1/models")) return new Response(JSON.stringify([{ model_id: "eleven_multilingual_v2", name: "Multilingual v2", can_do_text_to_speech: true }]));
    throw new Error("unexpected upstream URL");
  });
});

test("TTS validates text and model, then returns audio bytes", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/v1/elevenlabs/text-to-speech/voice-123`, {
      method: "POST", headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ text: "မင်္ဂလာပါ", modelId: "eleven_multilingual_v2" }),
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "audio/mpeg");
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [1, 2, 3, 4]);
  }, async (url, options) => {
    if (url.endsWith("/v1/models")) return new Response(JSON.stringify([{ model_id: "eleven_multilingual_v2", can_do_text_to_speech: true }]));
    if (url.includes("/v1/text-to-speech/voice-123")) {
      assert.equal(options.headers["xi-api-key"], "test-elevenlabs-key");
      const body = JSON.parse(options.body);
      assert.equal(body.text, "မင်္ဂလာပါ");
      return new Response(new Uint8Array([1, 2, 3, 4]), { headers: { "content-type": "audio/mpeg" } });
    }
    throw new Error("unexpected upstream URL");
  });
});

test("TTS rejects unsupported model IDs", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/v1/elevenlabs/text-to-speech/voice-123`, {
      method: "POST", headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ text: "Hello", modelId: "made-up-model" }),
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "unsupported_model");
  }, async (url) => {
    assert.ok(url.endsWith("/v1/models"));
    return new Response(JSON.stringify([{ model_id: "eleven_multilingual_v2", can_do_text_to_speech: true }]));
  });
});
