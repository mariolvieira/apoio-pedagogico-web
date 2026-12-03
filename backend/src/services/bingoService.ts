function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateBingoCards(
  rawItems: string[],
  studentsCount: number,
  gridSize: 3 | 4 = 3,
): string[][] {
  const cleaned = Array.from(
    new Set(rawItems.map((item) => item.trim()).filter(Boolean)),
  );
  const cellsNeeded = gridSize * gridSize;

  if (cleaned.length < cellsNeeded) {
    throw new Error(
      `Informe ao menos ${cellsNeeded} itens únicos para montar cartelas ${gridSize}x${gridSize}.`,
    );
  }

  const safeStudents = Math.min(Math.max(studentsCount, 1), 60);
  const cards: string[][] = [];
  const seenSignatures = new Set<string>();

  for (let i = 0; i < safeStudents; i++) {
    let candidate = shuffleArray(cleaned).slice(0, cellsNeeded);
    let signature = candidate.join("|");
    let attempts = 0;

    while (seenSignatures.has(signature) && attempts < 15) {
      candidate = shuffleArray(cleaned).slice(0, cellsNeeded);
      signature = candidate.join("|");
      attempts++;
    }

    seenSignatures.add(signature);
    cards.push(candidate);
  }

  return cards;
}
