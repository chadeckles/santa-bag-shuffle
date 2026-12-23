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
    await get("reset-game").fire("click");
    get("mode-playlist").checked = false;
    get("music").files = [new Blob(["test"])];
    await get("start-game").fire("click");
    await get("start-music").fire("click");
    await get("stop-music").fire("click");
    assert.equal(notes, 6);
    assert.equal(get("phase-label").textContent, "MUSIC STOPPED");
  } finally {
    globalThis.setTimeout = realSetTimeout;
    globalThis.clearTimeout = realClearTimeout;
  }
});
