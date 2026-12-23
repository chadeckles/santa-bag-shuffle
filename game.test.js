import test from "node:test";
import assert from "node:assert/strict";
import { makeDeck, parsePlayers, shuffle } from "./game.js";
import { questions } from "./questions.js";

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
  const cards = Array.from({ length: 105 }, () => deck.draw());
  assert.equal(new Set(cards).size, 105);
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

test("the built-in deck has three complete and unique categories", () => {
  assert.equal(questions.length, 105);
  assert.equal(new Set(questions.map(q => q.question)).size, questions.length);
  for (const type of ["Pick Three", "Multiple Choice", "Fill in the Blank"]) {
    assert.equal(questions.filter(q => q.type === type).length, 35);
  }
  for (const question of questions) {
    assert.ok(question.question && question.answer);
    if (question.type === "Multiple Choice") {
      assert.equal(question.options.length, 4);
      assert.equal(new Set(question.options).size, 4);
      const index = question.answer.charCodeAt(0) - 65;
      assert.ok(index >= 0 && index < 4);
      assert.equal(question.answer.slice(3), question.options[index]);
    } else {
      assert.equal(question.options, undefined);
    }
  }
});

test("the overly simple candy question is not in the deck", () => {
  assert.ok(questions.every(question => !/candy\s+______/i.test(question.question)));
});
