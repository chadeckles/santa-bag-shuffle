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
  if (!questions.length) throw new Error("The question deck is empty.");
  const categories = shuffle([...new Set(questions.map(question => question.type))], random);
  const refill = () => new Map(categories.map(type => [
    type,
    shuffle(questions.filter(question => question.type === type), random)
  ]));
  let remaining = refill();
  let categoryIndex = 0;
  return {
    draw() {
      if ([...remaining.values()].every(cards => cards.length === 0)) remaining = refill();
      while (!remaining.get(categories[categoryIndex]).length) {
        categoryIndex = (categoryIndex + 1) % categories.length;
      }
      const card = remaining.get(categories[categoryIndex]).pop();
      categoryIndex = (categoryIndex + 1) % categories.length;
      return card;
    }
  };
}

export function randomStopDelay(random = Math.random) {
  return 8000 + Math.floor(random() * 12001);
}
