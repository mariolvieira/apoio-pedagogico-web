import type { Request, Response } from "express";
import { generateBingoCards } from "../services/bingoService.js";
import type { PedagogyPreset } from "../types/PedagogyPreset.js";
import type { BingoRequestBody } from "../types/BingoRequestBody.js";

const presetsStore: PedagogyPreset[] = [
  {
    id: "preset-vogais-basico",
    title: "Vogais e Animais - Educação Infantil",
    tool: "flashcards",
    createdAt: new Date().toISOString(),
    payload: {
      theme: "Alfabeto e Vogais",
      fontStyle: "bastao",
      showCutLines: true,
      cards: [
        { label: "A - ABELHA", icon: "🐝" },
        { label: "E - ELEFANTE", icon: "🐘" },
        { label: "I - ILHA", icon: "🏝️" },
        { label: "O - OVELHA", icon: "🐑" },
        { label: "U - UVA", icon: "🍇" },
        { label: "B - BOLA", icon: "⚽" },
      ],
    },
  },
];

export function listPresets(_req: Request, res: Response): void {
  res.json({ data: presetsStore });
}

export function createPreset(req: Request, res: Response): void {
  const { title, tool, payload } = req.body as Partial<PedagogyPreset>;

  if (!title || !tool || !payload) {
    res
      .status(400)
      .json({ error: "Campos title, tool e payload são obrigatórios." });
    return;
  }

  const newPreset: PedagogyPreset = {
    id: `preset-${Date.now()}`,
    title: String(title).trim(),
    tool,
    createdAt: new Date().toISOString(),
    payload,
  };

  presetsStore.unshift(newPreset);
  res.status(201).json({ data: newPreset });
}

export function createBingoSheet(req: Request, res: Response): void {
  try {
    const body = req.body as BingoRequestBody;
    const cards = generateBingoCards(
      body.items ?? [],
      Number(body.studentsCount ?? 10),
      body.gridSize ?? 3,
    );
    res.json({ cards });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao gerar cartelas.";
    res.status(400).json({ error: message });
  }
}
