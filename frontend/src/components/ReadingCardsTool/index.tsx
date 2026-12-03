import React, { useEffect, useState } from "react";
import styles from "./styles.module.css";
import type { FontMode } from "../../types/FontMode";
import { clearDraft, loadDraft, saveDraft } from "../../utils/draftStorage";
import { A4Sheet } from "../A4Sheet";

type CardsPerSheet = 1 | 2 | 3 | 4 | 5 | 6;

interface ReadingCardsDraft {
  rawLines: string;
  cardsPerSheet: CardsPerSheet;
  fontMode: FontMode;
  withDrawingBox: boolean;
}

interface LayoutMetrics {
  cols: number;
  rows: number;
  fontSize: number;
  padding: string;
  gap: string;
  innerGap: string;
  drawingMinH: string;
}

const DRAFT_KEY = "reading-cards";

const DEFAULT_VALUES: ReadingCardsDraft = {
  rawLines: "BO - LA\nCA - SA\nPA - TO\nA bola é azul.",
  cardsPerSheet: 4,
  fontMode: "bastao",
  withDrawingBox: true,
};

const VALID_CARDS_PER_SHEET: CardsPerSheet[] = [1, 2, 3, 4, 5, 6];
const VALID_FONTS: FontMode[] = ["bastao", "imprensa", "cursiva"];

function getLayoutMetrics(perSheet: CardsPerSheet): LayoutMetrics {
  switch (perSheet) {
    case 1:
      return {
        cols: 1,
        rows: 1,
        fontSize: 48,
        padding: "24px",
        gap: "0px",
        innerGap: "14px",
        drawingMinH: "120px",
      };
    case 2:
      return {
        cols: 1,
        rows: 2,
        fontSize: 36,
        padding: "18px",
        gap: "12px",
        innerGap: "10px",
        drawingMinH: "72px",
      };
    case 3:
    case 4:
      return {
        cols: 2,
        rows: 2,
        fontSize: 26,
        padding: "14px",
        gap: "10px",
        innerGap: "8px",
        drawingMinH: "54px",
      };
    case 5:
    case 6:
    default:
      return {
        cols: 2,
        rows: 3,
        fontSize: 21,
        padding: "10px",
        gap: "8px",
        innerGap: "6px",
        drawingMinH: "38px",
      };
  }
}

export const ReadingCardsTool: React.FC = () => {
  const [initialDraft] = useState(() =>
    loadDraft<ReadingCardsDraft>(DRAFT_KEY),
  );

  const [rawLines, setRawLines] = useState<string>(
    typeof initialDraft?.rawLines === "string"
      ? initialDraft.rawLines
      : DEFAULT_VALUES.rawLines,
  );
  const [cardsPerSheet, setCardsPerSheet] = useState<CardsPerSheet>(
    typeof initialDraft?.cardsPerSheet === "number" &&
      VALID_CARDS_PER_SHEET.includes(
        initialDraft.cardsPerSheet as CardsPerSheet,
      )
      ? (initialDraft.cardsPerSheet as CardsPerSheet)
      : DEFAULT_VALUES.cardsPerSheet,
  );
  const [fontMode, setFontMode] = useState<FontMode>(
    initialDraft?.fontMode && VALID_FONTS.includes(initialDraft.fontMode)
      ? initialDraft.fontMode
      : DEFAULT_VALUES.fontMode,
  );
  const [withDrawingBox, setWithDrawingBox] = useState<boolean>(
    typeof initialDraft?.withDrawingBox === "boolean"
      ? initialDraft.withDrawingBox
      : DEFAULT_VALUES.withDrawingBox,
  );

  useEffect(() => {
    saveDraft<ReadingCardsDraft>(DRAFT_KEY, {
      rawLines,
      cardsPerSheet,
      fontMode,
      withDrawingBox,
    });
  }, [rawLines, cardsPerSheet, fontMode, withDrawingBox]);

  function handleReset() {
    clearDraft(DRAFT_KEY);
    setRawLines(DEFAULT_VALUES.rawLines);
    setCardsPerSheet(DEFAULT_VALUES.cardsPerSheet);
    setFontMode(DEFAULT_VALUES.fontMode);
    setWithDrawingBox(DEFAULT_VALUES.withDrawingBox);
  }

  const items = rawLines
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const safeItems = items.length > 0 ? items : ["BO - LA"];
  const metrics = getLayoutMetrics(cardsPerSheet);

  const sheets: string[][] = [];
  for (let i = 0; i < safeItems.length; i += cardsPerSheet) {
    sheets.push(safeItems.slice(i, i + cardsPerSheet));
  }

  const gridStyle = {
    "--card-cols": String(metrics.cols),
    "--card-rows": String(metrics.rows),
    "--card-font-size": `${metrics.fontSize}px`,
    "--card-padding": metrics.padding,
    "--card-gap": metrics.gap,
    "--card-inner-gap": metrics.innerGap,
    "--drawing-min-h": metrics.drawingMinH,
  } as React.CSSProperties;

  return (
    <div className={styles.wrapper}>
      <div className="sidebar">
        <h3>Fichas de Leitura e Sílabas</h3>
        <div className="field">
          <label>Palavras, sílabas ou frases (1 por linha)</label>
          <textarea
            rows={7}
            value={rawLines}
            onChange={(e) => setRawLines(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Fichas por folha A4 (1 a 6)</label>
          <select
            value={cardsPerSheet}
            onChange={(e) =>
              setCardsPerSheet(Number(e.target.value) as CardsPerSheet)
            }
          >
            <option value={1}>1 por folha (folha inteira)</option>
            <option value={2}>2 por folha (uma abaixo da outra)</option>
            <option value={3}>3 por folha (grade de 4)</option>
            <option value={4}>4 por folha (grade de 4)</option>
            <option value={5}>5 por folha (grade 2×3)</option>
            <option value={6}>6 por folha (grade 2×3)</option>
          </select>
        </div>
        <div className="field">
          <label>Fonte</label>
          <select
            value={fontMode}
            onChange={(e) => setFontMode(e.target.value as FontMode)}
          >
            <option value="bastao">Bastão Maiúscula</option>
            <option value="imprensa">Imprensa</option>
            <option value="cursiva">Cursiva</option>
          </select>
        </div>
        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={withDrawingBox}
            onChange={(e) => setWithDrawingBox(e.target.checked)}
          />
          Incluir espaço para ilustração do aluno
        </label>
        <button type="button" className="btn btn-primary" onClick={handleReset}>
          Restaurar padrão
        </button>
      </div>

      <div className="preview-area">
        {sheets.map((sheetItems, sheetIdx) => (
          <A4Sheet key={sheetIdx} pageNumber={sheetIdx + 1}>
            <h2 className={styles.sheetHeading}>Fichas de Leitura</h2>
            <div className={`cut-grid ${styles.cardsGrid}`} style={gridStyle}>
              {sheetItems.map((text, idx) => (
                <div key={idx} className={`cut-cell ${styles.readingCell}`}>
                  <div className={`font-${fontMode} ${styles.cardWord}`}>
                    {text}
                  </div>
                  {withDrawingBox && (
                    <div className={styles.drawingBox}>Desenhe aqui</div>
                  )}
                </div>
              ))}
            </div>
          </A4Sheet>
        ))}
      </div>
    </div>
  );
};
