import React, { useEffect, useState } from "react";
import styles from "./styles.module.css";
import { requestBingoCards } from "../../services/bingoService";
import { clearDraft, loadDraft, saveDraft } from "../../utils/draftStorage";
import { A4Sheet } from "../A4Sheet";

type CardsPerSheet = 4 | 5 | 6 | 7 | 8;

interface BingoDraft {
  itemsInput: string;
  cardsCount: number;
  cardsPerSheet: CardsPerSheet;
  cards: string[][];
}

const DRAFT_KEY = "bingo-generator";

const CARDS_PER_SHEET_OPTIONS: CardsPerSheet[] = [4, 5, 6, 7, 8];

const DEFAULT_ITEMS_INPUT =
  "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20";
const DEFAULT_CARDS_COUNT = 8;
const DEFAULT_CARDS_PER_SHEET: CardsPerSheet = 4;
const MAX_CARDS_COUNT = 40;

function getGridLayout(count: CardsPerSheet) {
  if (count === 4) {
    return {
      cols: 2,
      rows: 2,
      gap: "10px",
      cellPadding: "10px",
      titleSize: "13px",
      matrixGap: "4px",
      cellFont: "15px",
    };
  }
  if (count <= 6) {
    return {
      cols: 2,
      rows: 3,
      gap: "8px",
      cellPadding: "7px",
      titleSize: "11px",
      matrixGap: "3px",
      cellFont: "12px",
    };
  }
  return {
    cols: 2,
    rows: 4,
    gap: "6px",
    cellPadding: "5px",
    titleSize: "10px",
    matrixGap: "2px",
    cellFont: "11px",
  };
}

function buildLocalCards(items: string[], cardsCount: number): string[][] {
  const unique = Array.from(
    new Set(items.map((x) => x.trim()).filter(Boolean)),
  );
  const pool =
    unique.length >= 9
      ? unique
      : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

  const totalCards = Math.min(Math.max(cardsCount, 1), MAX_CARDS_COUNT);
  const result: string[][] = [];

  for (let c = 0; c < totalCards; c++) {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    result.push(copy.slice(0, 9));
  }
  return result;
}

function isValidCardsMatrix(value: unknown): value is string[][] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 9 &&
        row.every((cell) => typeof cell === "string"),
    )
  );
}

export const BingoGeneratorTool: React.FC = () => {
  const [initialDraft] = useState(() => loadDraft<BingoDraft>(DRAFT_KEY));

  const initialItems =
    typeof initialDraft?.itemsInput === "string"
      ? initialDraft.itemsInput
      : DEFAULT_ITEMS_INPUT;

  const initialCount =
    typeof initialDraft?.cardsCount === "number" &&
    Number.isFinite(initialDraft.cardsCount)
      ? Math.min(
          MAX_CARDS_COUNT,
          Math.max(1, Math.round(initialDraft.cardsCount)),
        )
      : DEFAULT_CARDS_COUNT;

  const initialPerSheet =
    typeof initialDraft?.cardsPerSheet === "number" &&
    CARDS_PER_SHEET_OPTIONS.includes(
      initialDraft.cardsPerSheet as CardsPerSheet,
    )
      ? (initialDraft.cardsPerSheet as CardsPerSheet)
      : DEFAULT_CARDS_PER_SHEET;

  const [itemsInput, setItemsInput] = useState<string>(initialItems);
  const [cardsCount, setCardsCount] = useState<number>(initialCount);
  const [cardsCountInput, setCardsCountInput] = useState<string>(
    String(initialCount),
  );
  const [cardsCountError, setCardsCountError] = useState<string | null>(null);
  const [cardsPerSheet, setCardsPerSheet] =
    useState<CardsPerSheet>(initialPerSheet);
  const [cards, setCards] = useState<string[][]>(() => {
    if (isValidCardsMatrix(initialDraft?.cards)) {
      return initialDraft.cards;
    }
    const parsed = initialItems
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return buildLocalCards(parsed, initialCount);
  });
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    saveDraft<BingoDraft>(DRAFT_KEY, {
      itemsInput,
      cardsCount,
      cardsPerSheet,
      cards,
    });
  }, [itemsInput, cardsCount, cardsPerSheet, cards]);

  function handleCardsCountChange(rawValue: string) {
    if (!/^-?\d*$/.test(rawValue)) return;

    setCardsCountInput(rawValue);

    if (rawValue.trim() === "" || rawValue === "-") {
      return;
    }

    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;

    if (parsed >= 1) {
      const clamped = Math.min(MAX_CARDS_COUNT, Math.round(parsed));
      setCardsCount(clamped);
      setCardsCountError(null);
    }
  }

  async function handleGenerate() {
    const trimmed = cardsCountInput.trim();
    const numericCount = trimmed === "" ? 0 : Number(trimmed);

    if (!Number.isFinite(numericCount) || numericCount < 1) {
      setCardsCountError(
        "Informe pelo menos 1 cartela antes de embaralhar e gerar.",
      );
      setStatusMsg("");
      return;
    }

    const safeCount = Math.min(MAX_CARDS_COUNT, Math.round(numericCount));
    setCardsCount(safeCount);
    setCardsCountInput(String(safeCount));
    setCardsCountError(null);

    const parsedItems = itemsInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const serverCards = await requestBingoCards(parsedItems, safeCount, 3);
      setCards(serverCards);
      setStatusMsg("Cartelas geradas via API.");
    } catch {
      setCards(buildLocalCards(parsedItems, safeCount));
      setStatusMsg("Cartelas geradas localmente.");
    }
  }

  function handleReset() {
    clearDraft(DRAFT_KEY);
    const defaultParsed = DEFAULT_ITEMS_INPUT.split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setItemsInput(DEFAULT_ITEMS_INPUT);
    setCardsCount(DEFAULT_CARDS_COUNT);
    setCardsCountInput(String(DEFAULT_CARDS_COUNT));
    setCardsCountError(null);
    setCardsPerSheet(DEFAULT_CARDS_PER_SHEET);
    setCards(buildLocalCards(defaultParsed, DEFAULT_CARDS_COUNT));
    setStatusMsg("Rascunho restaurado ao padrão.");
  }

  const sheets: string[][][] = [];
  for (let i = 0; i < cards.length; i += cardsPerSheet) {
    sheets.push(cards.slice(i, i + cardsPerSheet));
  }

  const layout = getGridLayout(cardsPerSheet);

  const gridStyle = {
    "--bingo-cols": String(layout.cols),
    "--bingo-rows": String(layout.rows),
    "--bingo-gap": layout.gap,
    "--bingo-cell-padding": layout.cellPadding,
    "--bingo-title-size": layout.titleSize,
    "--bingo-matrix-gap": layout.matrixGap,
    "--bingo-cell-font": layout.cellFont,
  } as React.CSSProperties;

  return (
    <div className={styles.wrapper}>
      <div className="sidebar">
        <h3>Bingo Educativo (A4)</h3>
        <div className="field">
          <label>
            Letras, sílabas ou números (separados por vírgula ou linha)
          </label>
          <textarea
            rows={5}
            value={itemsInput}
            onChange={(e) => setItemsInput(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="cards-count-input">Quantidade de cartelas</label>
          <input
            id="cards-count-input"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_CARDS_COUNT}
            value={cardsCountInput}
            aria-invalid={Boolean(cardsCountError)}
            style={
              cardsCountError
                ? { borderColor: "var(--accent-danger)" }
                : undefined
            }
            onChange={(e) => handleCardsCountChange(e.target.value)}
          />
          {cardsCountError && (
            <span
              role="alert"
              style={{
                color: "var(--text-danger)",
                fontSize: "0.75rem",
                fontWeight: 600,
              }}
            >
              {cardsCountError}
            </span>
          )}
        </div>
        <div className="field">
          <label>Cartelas por folha A4 (4 a 8)</label>
          <select
            value={cardsPerSheet}
            onChange={(e) =>
              setCardsPerSheet(Number(e.target.value) as CardsPerSheet)
            }
          >
            {CARDS_PER_SHEET_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option} cartelas por folha
              </option>
            ))}
          </select>
        </div>
        <div className={styles.buttonsWrapper}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGenerate}
          >
            Embaralhar e Gerar Cartelas
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleReset}
          >
            Restaurar padrão
          </button>
        </div>

        {statusMsg && <p className={styles.statusMessage}>{statusMsg}</p>}
      </div>

      <div className="preview-area">
        {sheets.map((sheetCards, sheetIdx) => (
          <A4Sheet key={sheetIdx} pageNumber={sheetIdx + 1}>
            <div className={`cut-grid ${styles.bingoGrid}`} style={gridStyle}>
              {sheetCards.map((cells, cIdx) => (
                <div key={cIdx} className="cut-cell">
                  <div className={styles.cardTitle}>
                    BINGO — Cartela #{sheetIdx * cardsPerSheet + cIdx + 1}
                  </div>
                  <div className={styles.cardMatrix}>
                    {cells.map((cell, cellIdx) => (
                      <div key={cellIdx} className={styles.cardCell}>
                        {cell}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </A4Sheet>
        ))}
      </div>
    </div>
  );
};
