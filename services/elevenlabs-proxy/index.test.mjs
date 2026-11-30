import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./index.mjs";

async function withServer(fn, fetchImpl, env = {}) {
  const server = createApp({
    env: { ELEVENLABS_API_KEY: "test-elevenlabs-key", ...env },
    fetchImpl,
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { await fn(`http://127.0.0.1:${address.port}`); }
  finally { await new Promise((resolve) => server.close(resolve)); }
}

const modelsPayload = [{
  model_id: "eleven_multilingual_v2",
  name: "Multilingual v2",
  can_do_text_to_speech: true,
  languages: [{ name: "Burmese" }],
}];
const voicesPayload = {
  voices: [
    { voice_id: "voice-en", name: "English voice", verified_languages: [{ language: "English", language_id: "en" }] },
    { voice_id: "voice-my", name: "Burmese voice", verified_languages: [{ language: "Burmese", language_id: "my" }] },
  ],
};

test("health reports configuration without exposing credentials", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/health`);
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.elevenLabsConfigured, true);
    assert.equal(data.accessMode, "public-rate-limited");
    assert.equal(JSON.stringify(data).includes("test-elevenlabs-key"), false);
  }, async () => { throw new Error("unexpected upstream request"); });
});

test("public model catalog auto-selects a Burmese voice without a proxy token", async () => {
  await withServer(async (base) => {
    const models = await fetch(`${base}/v1/elevenlabs/models`);
    assert.equal(models.status, 200);
    assert.deepEqual((await models.json()).models.map((model) => model.modelId), ["eleven_multilingual_v2"]);
    const config = await fetch(`${base}/v1/config`);
    const data = await config.json();
    assert.equal(config.status, 200);
    assert.equal(data.elevenLabs.voiceConfigured, true);
    assert.equal(data.elevenLabs.voiceName, "Burmese voice");
    assert.equal(data.elevenLabs.voiceSelection, "burmese_match");
  }, async (url, options) => {
    assert.equal(options.headers["xi-api-key"], "test-elevenlabs-key");
    if (url.endsWith("/v1/models")) return new Response(JSON.stringify(modelsPayload));
    if (url.includes("/v2/voices")) return new Response(JSON.stringify(voicesPayload));
    throw new Error(`unexpected upstream URL: ${url}`);
  });
});

test("TTS uses the automatically selected Burmese voice and returns audio bytes", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/v1/elevenlabs/text-to-speech`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "မင်္ဂလာပါ", modelId: "eleven_multilingual_v2" }),
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "audio/mpeg");
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [1, 2, 3, 4]);
  }, async (url, options) => {
    if (url.endsWith("/v1/models")) return new Response(JSON.stringify(modelsPayload));
    if (url.includes("/v2/voices")) return new Response(JSON.stringify(voicesPayload));
    if (url.includes("/v1/text-to-speech/voice-my")) {
      assert.equal(options.headers["xi-api-key"], "test-elevenlabs-key");
      const body = JSON.parse(options.body);
      assert.equal(body.text, "မင်္ဂလာပါ");
      assert.equal(body.model_id, "eleven_multilingual_v2");
      return new Response(new Uint8Array([1, 2, 3, 4]), { headers: { "content-type": "audio/mpeg" } });
    }
    throw new Error(`unexpected upstream URL: ${url}`);
  });
});

test("TTS rejects unsupported model IDs", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/v1/elevenlabs/text-to-speech`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "Hello", modelId: "made-up-model" }),
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "unsupported_model");
  }, async (url) => {
    assert.ok(url.endsWith("/v1/models"));
    return new Response(JSON.stringify(modelsPayload));
  });
});

test("TTS falls back to the first account voice when language metadata is absent", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/v1/config`);
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.elevenLabs.voiceName, "Default account voice");
    assert.equal(data.elevenLabs.voiceSelection, "first_available_fallback");
  }, async (url) => {
    if (url.includes("/v2/voices")) return new Response(JSON.stringify({ voices: [{ voice_id: "voice-default", name: "Default account voice" }] }));
    throw new Error(`unexpected upstream URL: ${url}`);
  });
});
