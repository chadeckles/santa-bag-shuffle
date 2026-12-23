export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function parsePlayers(text) {
  return text.split(/\r?\n/).map(name => name.trim()).filter(Boolean);
}

export function makeDeck(questions, random = Math.random) {
  let remaining = shuffle(questions, random);
  return {
    draw() {
      if (!remaining.length) remaining = shuffle(questions, random);
      if (!remaining.length) throw new Error("The question deck is empty.");
      return remaining.pop();
    }
  };
}

export function randomStopDelay(random = Math.random) {
  return 8000 + Math.floor(random() * 12001);
}
