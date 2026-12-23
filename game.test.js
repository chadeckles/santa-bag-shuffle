import test from "node:test";
import assert from "node:assert/strict";
import { makeDeck, parsePlayers, randomStopDelay, shuffle } from "./game.js";
import { questions } from "./questions.js";

test("player names are trimmed and blank lines ignored", () => {
  assert.deepEqual(parsePlayers("  Holly \n\n Nick\r\n"), ["Holly", "Nick"]);
});

test("shuffle returns a permutation without mutating its input", () => {
  const input = [1, 2, 3];
  assert.deepEqual(shuffle(input, () => 0), [2, 3, 1]);
  assert.deepEqual(input, [1, 2, 3]);
});

test("deck draws every question once before reshuffling", () => {
  const deck = makeDeck(["a", "b", "c"], () => 0);
  assert.equal(new Set([deck.draw(), deck.draw(), deck.draw()]).size, 3);
  assert.ok(["a", "b", "c"].includes(deck.draw()));
  assert.throws(() => makeDeck([]).draw(), /empty/);
});

test("music stops between 8 and 20 seconds", () => {
  assert.equal(randomStopDelay(() => 0), 8000);
  assert.equal(randomStopDelay(() => 0.999999), 20000);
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
