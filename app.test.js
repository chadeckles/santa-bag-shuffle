import test from "node:test";
import assert from "node:assert/strict";

test("manual music stops support retries, the two-box limit, and the final reveal", async () => {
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
    createElement() { return node(); }
  };
  globalThis.confirm = () => true;
  await import("./app.js");
  const get = id => document.getElementById(id);
  get("players").value = "Holly\nNick";
  get("box-count").value = "5";
  await get("start-game").fire("click");
  assert.match(get("setup-error").textContent, /from 1 to 4/);
  get("box-count").value = "3";
  await get("start-game").fire("click");
  assert.equal(get("setup-error").textContent, "");
  await get("music-stopped").fire("click");
  assert.equal(get("choose-player").hidden, false);
  await get("draw-question").fire("click");
  assert.match(get("play-error").textContent, /select the player/i);
  get("current-player").value = "0";
  await get("draw-question").fire("click");
  await get("incorrect").fire("click");
  assert.match(get("round-description").textContent, /leave the prize boxes in the bag/i);
  for (let win = 1; win <= 2; win++) {
    await get("music-stopped").fire("click");
    get("current-player").value = "0";
    await get("draw-question").fire("click");
    await get("correct").fire("click");
    assert.equal(get("progress-text").textContent, `${win} / 3`);
  }
  assert.match(get("round-description").textContent, /leave the passing circle/i);
  await get("music-stopped").fire("click");
  assert.equal(get("current-player").children.length, 2);
  assert.equal(get("current-player").children[1].value, "1");
  get("current-player").value = "1";
  await get("draw-question").fire("click");
  await get("correct").fire("click");
  assert.equal(get("finish").hidden, false);
  assert.match(get("finish-description").textContent, /Nick, choose the last prize box/);
  await get("reset-game").fire("click");
  assert.equal(get("setup").hidden, false);
  assert.equal(get("music-stopped").hidden, false);
});
