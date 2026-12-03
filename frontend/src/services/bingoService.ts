import API_BASE_URL from "./api";

export async function requestBingoCards(
  items: string[],
  studentsCount: number,
  gridSize: 3 | 4 = 3,
): Promise<string[][]> {
  const res = await fetch(`${API_BASE_URL}/api/bingo/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, studentsCount, gridSize }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Erro ao gerar cartelas no servidor.");
  }
  const json = await res.json();
  return json.cards ?? [];
}
