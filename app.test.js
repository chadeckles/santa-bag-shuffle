import test from "node:test";
import assert from "node:assert/strict";

test("playlist rounds ring the bell, keep boxes in the bag on a miss, and still support local files", async () => {
  const nodes = new Map();
  function node(id = "") {
    return {
      id, hidden: false, textContent: "", value: "", checked: false, files: [],
      style: {}, classList: { toggle() {} }, listeners: {},
      addEventListener(type, handler) { this.listeners[type] = handler; },
      async fire(type) { return this.listeners[type]?.({ target: this }); },
      replaceChildren(...children) { this.children = children; },
      append(...children) { (this.children ||= []).push(...children); }
    };
  }
  globalThis.document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, node(id));
      return nodes.get(id);
    },
    createElement() { return node(); },
    querySelectorAll() { return [this.getElementById("mode-playlist"), this.getElementById("mode-files")]; }
  };
  let notes = 0;
  class FakeContext {
    state = "running";
    currentTime = 0;
    destination = {};
    createOscillator() {
      return { frequency: { setValueAtTime() {} }, connect() {}, start() { notes++; }, stop() {} };
    }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    async resume() { this.state = "running"; }
  }
  globalThis.window = { AudioContext: FakeContext };
  globalThis.Audio = class {
    addEventListener() {}
    pause() {}
    load() {}
    removeAttribute() {}
    async play() {}
  };
  globalThis.URL.createObjectURL = () => "blob:test";
  globalThis.URL.revokeObjectURL = () => {};
  globalThis.confirm = () => true;
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  let timeout;
  globalThis.setTimeout = callback => { timeout = callback; return 1; };
  globalThis.clearTimeout = () => { timeout = undefined; };
  try {
    await import("./app.js");
    const get = id => document.getElementById(id);
    get("mode-playlist").checked = true;
    get("players").value = "Holly\nNick";
    get("box-count").value = "5";
    await get("start-game").fire("click");
    assert.match(get("setup-error").textContent, /from 1 to 4/);
    get("box-count").value = "3";
    await get("test-bell").fire("click");
    assert.equal(notes, 3);
    await get("start-game").fire("click");
    assert.equal(get("setup-error").textContent, "");
    await get("start-music").fire("click");
    assert.equal(typeof timeout, "function");
    timeout();
    assert.equal(notes, 6);
    assert.equal(get("choose-player").hidden, false);
    assert.match(get("round-description").textContent, /pause the playlist yourself/i);
    get("current-player").value = "0";
    await get("draw-question").fire("click");
    await get("incorrect").fire("click");
    assert.match(get("round-description").textContent, /leave the prize boxes in the bag/i);
    assert.match(get("round-description").textContent, /restart your playlist/i);
    for (let win = 1; win <= 2; win++) {
      await get("start-music").fire("click");
      await get("stop-music").fire("click");
      get("current-player").value = "0";
      await get("draw-question").fire("click");
      await get("correct").fire("click");
      assert.equal(get("progress-text").textContent, `${win} / 3`);
    }
    assert.match(get("round-description").textContent, /leave the passing circle/i);
    await get("start-music").fire("click");
    await get("stop-music").fire("click");
    assert.equal(get("current-player").children.length, 2);
    assert.equal(get("current-player").children[1].value, "1");
    get("current-player").value = "1";
    await get("draw-question").fire("click");
    await get("correct").fire("click");
    assert.equal(get("finish").hidden, false);
    assert.match(get("finish-description").textContent, /Nick, choose the last prize box/);
    const playlistNotes = notes;
    await get("reset-game").fire("click");
    get("mode-playlist").checked = false;
    get("music").files = [new Blob(["test"])];
    await get("start-game").fire("click");
    await get("start-music").fire("click");
    await get("stop-music").fire("click");
    assert.equal(notes, playlistNotes);
    assert.equal(get("phase-label").textContent, "MUSIC STOPPED");
    await get("reset-game").fire("click");
    const calls = [];
    window.MusicKit = {
      async configure() { calls.push("configure"); },
      getInstance() {
        return {
          async authorize() { calls.push("authorize"); },
          async setQueue() { calls.push("queue"); },
          async play() { calls.push("play"); },
          async pause() { calls.push("pause"); }
        };
      }
    };
    get("mode-apple").checked = true;
    get("apple-token").value = "test-token";
    get("apple-url").value = "https://music.apple.com/us/playlist/festive/pl.123";
    await get("connect-apple").fire("click");
    assert.match(get("apple-status").textContent, /connected/i);
    assert.equal(get("apple-token").value, "");
    await get("start-game").fire("click");
    await get("start-music").fire("click");
    await get("stop-music").fire("click");
    assert.deepEqual(calls, ["configure", "authorize", "queue", "play", "pause"]);
    assert.equal(get("phase-label").textContent, "MUSIC STOPPED");
  } finally {
    globalThis.setTimeout = realSetTimeout;
    globalThis.clearTimeout = realClearTimeout;
  }
});
