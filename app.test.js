import test from "node:test";
import assert from "node:assert/strict";

test("YouTube rounds pause, support retries, enforce the two-box limit, and finish", async () => {
  const nodes = new Map();
  function node() {
    return {
      hidden: false, textContent: "", value: "", style: {}, classList: { toggle() {} }, listeners: {},
      addEventListener(type, handler) { this.listeners[type] = handler; },
      async fire(type) { return this.listeners[type]?.({ target: this }); },
      replaceChildren(...children) { this.children = children; },
      append(...children) { (this.children ||= []).push(...children); }
    };
  }
  globalThis.document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, node());
      return nodes.get(id);
    },
    createElement() { return node(); },
    querySelector() { return node(); }
  };
  globalThis.confirm = () => true;
  const timers = new Map();
  let nextTimer = 1;
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  globalThis.setTimeout = (fn, delay) => { const id = nextTimer++; timers.set(id, { fn, delay }); return id; };
  globalThis.clearTimeout = id => timers.delete(id);
  let youtube;
  let blocked = true;
  globalThis.window = {
    location: { origin: "https://example.com" },
    YT: {
      Player: class {
        constructor(id, options) { this.options = options; youtube = this; }
        playVideo() {
          if (blocked) this.options.events.onAutoplayBlocked();
          else this.options.events.onStateChange({ data: 1 });
        }
        pauseVideo() { this.options.events.onStateChange({ data: 2 }); }
        destroy() {}
      }
    }
  };
  try {
  await import("./app.js");
  const get = id => document.getElementById(id);
  get("players").value = "Holly\nNick";
  get("box-count").value = "0";
  await get("start-game").fire("click");
  assert.match(get("setup-error").textContent, /greater than zero/);
  get("box-count").value = "3";
  get("youtube-url").value = "https://youtube.com/watch?v=a_YN0YWNM-w";
  await get("start-game").fire("click");
  assert.equal(get("setup-error").textContent, "");
  youtube.options.events.onReady();
  await get("start-round").fire("click");
  assert.match(get("play-error").textContent, /blocked playback/i);
  assert.equal(get("start-round").hidden, false);
  blocked = false;
  await get("start-round").fire("click");
  const randomTimer = [...timers.values()].find(timer => timer.delay >= 8000 && timer.delay <= 20000);
  assert.ok(randomTimer);
  youtube.options.events.onStateChange({ data: 3 });
  assert.ok(![...timers.values()].includes(randomTimer));
  youtube.options.events.onStateChange({ data: 1 });
  const resumedTimer = [...timers.values()].find(timer => timer.delay >= 8000 && timer.delay <= 20000);
  assert.ok(resumedTimer);
  resumedTimer.fn();
  assert.equal(get("choose-player").hidden, false);
  await get("draw-question").fire("click");
  assert.match(get("play-error").textContent, /select the player/i);
  get("current-player").value = "0";
  await get("draw-question").fire("click");
  await get("incorrect").fire("click");
  assert.match(get("round-description").textContent, /leave the prize boxes in the bag/i);
  for (let win = 1; win <= 2; win++) {
    await get("start-round").fire("click");
    await get("music-stopped").fire("click");
    get("current-player").value = "0";
    await get("draw-question").fire("click");
    await get("correct").fire("click");
    assert.equal(get("progress-text").textContent, `${win} / 3`);
  }
  assert.match(get("round-description").textContent, /leave the passing circle/i);
  await get("start-round").fire("click");
  await get("music-stopped").fire("click");
  assert.equal(get("current-player").children.length, 2);
  assert.equal(get("current-player").children[1].value, "1");
  get("current-player").value = "1";
  await get("draw-question").fire("click");
  await get("correct").fire("click");
  assert.equal(get("finish").hidden, false);
  assert.match(get("finish-description").textContent, /Nick, choose the last prize box/);
  await get("reset-game").fire("click");
  get("players").value = Array.from({ length: 11 }, (_, i) => `Player ${i + 1}`).join("\n");
  get("box-count").value = "16";
  await get("start-game").fire("click");
  assert.equal(get("setup-error").textContent, "");
  assert.equal(get("progress-text").textContent, "0 / 16");
  await get("reset-game").fire("click");
  get("players").value = "Holly\nNick";
  get("box-count").value = "5";
  await get("start-game").fire("click");
  assert.equal(get("setup-error").textContent, "");
  assert.equal(get("progress-text").textContent, "0 / 5");
  assert.equal(get("play").hidden, false);
  youtube.options.events.onReady();
  for (const player of ["0", "0", "1", "1"]) {
    await get("start-round").fire("click");
    await get("music-stopped").fire("click");
    get("current-player").value = player;
    await get("draw-question").fire("click");
    await get("correct").fire("click");
  }
  assert.equal(get("finish").hidden, false);
  assert.equal(get("progress-text").textContent, "4 / 5");
  assert.match(get("finish-description").textContent, /1 box remains in the bag/i);
  } finally {
    globalThis.clearTimeout = realClearTimeout;
    globalThis.setTimeout = realSetTimeout;
  }
});
