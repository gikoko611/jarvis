import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./index.mjs";

const token = "test-token-that-is-long-enough";

async function withServer(fn, fetchImpl) {
  const server = createApp({
    env: { ELEVENLABS_API_KEY: "test-elevenlabs-key", ELEVENLABS_VOICE_ID: "voice-123", JARVIS_PROXY_TOKEN: token },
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

test("model catalog is proxied without exposing the ElevenLabs key", async () => {
  await withServer(async (base) => {
    const models = await fetch(`${base}/v1/elevenlabs/models`, { headers: auth });
    assert.deepEqual((await models.json()).models.map((model) => model.modelId), ["eleven_multilingual_v2"]);
    const config = await fetch(`${base}/v1/config`, { headers: auth });
    assert.equal((await config.json()).elevenLabs.voiceConfigured, true);
  }, async (url, options) => {
    assert.equal(options.headers["xi-api-key"], "test-elevenlabs-key");
    assert.ok(url.endsWith("/v1/models"));
    return new Response(JSON.stringify([{ model_id: "eleven_multilingual_v2", name: "Multilingual v2", can_do_text_to_speech: true }]));
  });
});

