export interface BingoRequestBody {
  items: string[];
  studentsCount: number;
  cardsPerSheet: 2 | 4;
  gridSize?: 3 | 4;
}
