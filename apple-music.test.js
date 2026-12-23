import test from "node:test";
import assert from "node:assert/strict";
import { validatePlaylistUrl, connectAppleMusic } from "./apple-music.js";

test("validates Apple Music playlist URLs", () => {
  const url = "https://music.apple.com/us/playlist/christmas/pl.123";
  assert.equal(validatePlaylistUrl(url), url);
  for (const invalid of ["hello", "https://evil.example/playlist/a", "https://music.apple.com/us/album/a", "http://music.apple.com/us/playlist/a"]) {
    assert.throws(() => validatePlaylistUrl(invalid), /playlist link/);
  }
});

test("configures MusicKit, authorizes, and queues the playlist", async () => {
  const calls = [];
  const music = {
    async authorize() { calls.push("authorize"); },
    async setQueue(options) { calls.push(options); },
    async play() { calls.push("play"); },
    async pause() { calls.push("pause"); }
  };
  const sdk = {
    async configure(config) { calls.push(config); },
    getInstance() { return music; }
  };
  const url = "https://music.apple.com/us/playlist/christmas/pl.123";
  assert.equal(await connectAppleMusic(sdk, " token ", url), music);
  await music.play();
  await music.pause();
  assert.equal(calls[0].developerToken, "token");
  assert.deepEqual(calls.slice(1), ["authorize", { url }, "play", "pause"]);
  await assert.rejects(() => connectAppleMusic(sdk, "", url), /developer token/);
  await assert.rejects(() => connectAppleMusic({ ...sdk, configure: async () => { throw new Error("expired"); } }, "token", url), /expired/);
});
