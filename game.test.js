import test from "node:test";
import assert from "node:assert/strict";
import { makeDeck, parsePlayers, randomStopDelay, shuffle } from "./game.js";
import { questions } from "./questions.js";
import { ringBell } from "./bell.js";

test("player names are trimmed and blank lines ignored", () => {
  assert.deepEqual(parsePlayers("  Holly \n\n Nick\r\n"), ["Holly", "Nick"]);
});

test("shuffle returns a permutation without mutating its input", () => {
  const input = [1, 2, 3];
  assert.deepEqual(shuffle(input, () => 0), [2, 3, 1]);
  assert.deepEqual(input, [1, 2, 3]);
});

test("deck rotates categories and draws every card before reshuffling", () => {
  const deck = makeDeck(questions, () => 0);
  const cards = Array.from({ length: 45 }, () => deck.draw());
  assert.equal(new Set(cards).size, 45);
  for (let i = 0; i < cards.length; i += 3) {
    assert.equal(new Set(cards.slice(i, i + 3).map(card => card.type)).size, 3);
  }
  assert.ok(questions.includes(deck.draw()));
  assert.throws(() => makeDeck([]), /empty/);
});

test("deck handles categories of unequal sizes without repeating early", () => {
  const cards = [{ type: "a" }, { type: "a" }, { type: "a" }, { type: "b" }];
  const deck = makeDeck(cards, () => 0);
  assert.equal(new Set(Array.from({ length: 4 }, () => deck.draw())).size, 4);
  assert.ok(cards.includes(deck.draw()));
});

test("music stops between 8 and 20 seconds", () => {
  assert.equal(randomStopDelay(() => 0), 8000);
  assert.equal(randomStopDelay(() => 0.999999), 20000);
});

test("bell schedules three audible notes and rejects suspended audio", () => {
  const starts = [];
  const stops = [];
  const context = {
    state: "running",
    currentTime: 10,
    destination: {},
    createOscillator: () => ({
      frequency: { setValueAtTime() {} },
      connect() {},
      start: time => starts.push(time),
      stop: time => stops.push(time)
    }),
    createGain: () => ({
      gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {}
    })
  };
  ringBell(context);
  assert.deepEqual(starts, [10, 10.18, 10.36]);
  assert.equal(stops.length, 3);
  context.state = "suspended";
  assert.throws(() => ringBell(context), /audio is not running/);
});

test("the built-in deck has three complete and unique categories", () => {
  assert.equal(questions.length, 45);
  assert.equal(new Set(questions.map(q => q.question)).size, questions.length);
  for (const type of ["Pick Three", "Multiple Choice", "Fill in the Blank"]) {
    assert.equal(questions.filter(q => q.type === type).length, 15);
  }
  for (const question of questions) {
    assert.ok(question.question && question.answer);
    if (question.type === "Multiple Choice") {
      assert.equal(question.options.length, 4);
      const index = question.answer.charCodeAt(0) - 65;
      assert.equal(question.answer.slice(3), question.options[index]);
    }
  }
});
