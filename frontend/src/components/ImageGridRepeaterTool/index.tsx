import React, { useEffect, useState } from "react";
import styles from "./styles.module.css";
import { clearDraft, loadDraft, saveDraft } from "../../utils/draftStorage";
import { ImagePickerField } from "../ImagePickerField";
import { A4Sheet } from "../A4Sheet";

type HeightUnit = "mm" | "cm";

interface GridImageItem {
  id: string;
  src: string;
  copies: number;
  aspectRatio: number;
}

interface ExpandedCopy {
  key: string;
  src: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

interface ImageGridRepeaterDraft {
  items: GridImageItem[];
  heightInput: number;
  heightUnit: HeightUnit;
  gapMm: number;
  showCutBorder: boolean;
}

const DRAFT_KEY = "image-grid-repeater";
const DEFAULT_HEIGHT_INPUT = 5.5;
const DEFAULT_HEIGHT_UNIT: HeightUnit = "cm";
const DEFAULT_GAP_MM = 0;
const DEFAULT_SHOW_CUT_BORDER = true;

const USABLE_WIDTH_MM = 186;
const USABLE_HEIGHT_MM = 265;
const MIN_SIDE_MM = 15;
const MAX_COPIES = 200;

function createEmptyItem(): GridImageItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    src: "",
    copies: 1,
    aspectRatio: 1,
  };
}

function createInitialItems(): GridImageItem[] {
  return [{ id: "initial-1", src: "", copies: 1, aspectRatio: 1 }];
}

function isValidGridItems(value: unknown): value is GridImageItem[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof (item as GridImageItem).id === "string" &&
        typeof (item as GridImageItem).src === "string" &&
        typeof (item as GridImageItem).copies === "number" &&
        Number.isFinite((item as GridImageItem).copies) &&
        typeof (item as GridImageItem).aspectRatio === "number" &&
        Number.isFinite((item as GridImageItem).aspectRatio),
    )
  );
}

function getItemDimensionsMm(rawHeightMm: number, aspectRatio: number) {
  const safeRatio = aspectRatio > 0 ? aspectRatio : 1;

  let heightMm = Math.min(
    Math.max(rawHeightMm || MIN_SIDE_MM, MIN_SIDE_MM),
    USABLE_HEIGHT_MM,
  );
  let widthMm = heightMm * safeRatio;

  if (widthMm > USABLE_WIDTH_MM) {
    widthMm = USABLE_WIDTH_MM;
    heightMm = widthMm / safeRatio;
  }

  if (widthMm < MIN_SIDE_MM) {
    widthMm = MIN_SIDE_MM;
    heightMm = widthMm / safeRatio;
  }

  return {
    widthMm: Number(widthMm.toFixed(2)),
    heightMm: Number(heightMm.toFixed(2)),
  };
}

export const ImageGridRepeaterTool: React.FC = () => {
  const [initialDraft] = useState(() =>
    loadDraft<ImageGridRepeaterDraft>(DRAFT_KEY),
  );

  const initialUnit: HeightUnit =
    initialDraft?.heightUnit === "mm" || initialDraft?.heightUnit === "cm"
      ? initialDraft.heightUnit
      : DEFAULT_HEIGHT_UNIT;

  const [items, setItems] = useState<GridImageItem[]>(() =>
    isValidGridItems(initialDraft?.items)
      ? initialDraft.items
      : createInitialItems(),
  );
  const [copiesInputs, setCopiesInputs] = useState<Record<string, string>>(
    () => {
      const source = isValidGridItems(initialDraft?.items)
        ? initialDraft.items
        : createInitialItems();
      const map: Record<string, string> = {};
      source.forEach((item) => {
        map[item.id] = String(item.copies);
      });
      return map;
    },
  );
  const [touchedCopies, setTouchedCopies] = useState<Record<string, boolean>>(
    {},
  );
  const [addImageError, setAddImageError] = useState<string | null>(null);
  const [heightInput, setHeightInput] = useState<number>(
    typeof initialDraft?.heightInput === "number" &&
      Number.isFinite(initialDraft.heightInput) &&
      initialDraft.heightInput > 0
      ? initialDraft.heightInput
      : DEFAULT_HEIGHT_INPUT,
  );
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(initialUnit);
  const [gapMm, setGapMm] = useState<number>(
    typeof initialDraft?.gapMm === "number" &&
      Number.isFinite(initialDraft.gapMm)
      ? Math.min(20, Math.max(0, initialDraft.gapMm))
      : DEFAULT_GAP_MM,
  );
  const [showCutBorder, setShowCutBorder] = useState<boolean>(
    typeof initialDraft?.showCutBorder === "boolean"
      ? initialDraft.showCutBorder
      : DEFAULT_SHOW_CUT_BORDER,
  );

  useEffect(() => {
    saveDraft<ImageGridRepeaterDraft>(DRAFT_KEY, {
      items,
      heightInput,
      heightUnit,
      gapMm,
      showCutBorder,
    });
  }, [items, heightInput, heightUnit, gapMm, showCutBorder]);

  useEffect(() => {
    const activeItems = items.filter((item) => item.src.trim() !== "");
    if (activeItems.length === 0) return;

    let cancelled = false;

    activeItems.forEach((item) => {
      const img = new Image();
      img.crossOrigin = "anonymous";

      img.onload = () => {
        if (cancelled) return;
        const w = img.naturalWidth || 1;
        const h = img.naturalHeight || 1;
        const nextRatio = w / h;

        setItems((prev) =>
          prev.map((current) => {
            if (current.id !== item.id) return current;
            if (Math.abs(current.aspectRatio - nextRatio) < 0.001) {
              return current;
            }
            return { ...current, aspectRatio: nextRatio };
          }),
        );
      };

      img.onerror = () => {
        if (cancelled) return;
        setItems((prev) =>
          prev.map((current) =>
            current.id === item.id ? { ...current, aspectRatio: 1 } : current,
          ),
        );
      };

      img.src = item.src;
    });

    return () => {
      cancelled = true;
    };
  }, [items]);

  function handleAddImage() {
    const emptyIndex = items.findIndex((item) => item.src.trim() === "");
    if (emptyIndex !== -1) {
      setAddImageError(
        `Escolha um arquivo ou link em "Imagem ${emptyIndex + 1}" antes de adicionar outra imagem.`,
      );
      return;
    }

    const zeroCopiesIndex = items.findIndex((item) => {
      const rawText = copiesInputs[item.id];
      if (rawText !== undefined) {
        return rawText.trim() === "" || Number(rawText) <= 0;
      }
      return item.copies <= 0;
    });

    if (zeroCopiesIndex !== -1) {
      const targetItem = items[zeroCopiesIndex];
      setTouchedCopies((prev) => ({ ...prev, [targetItem.id]: true }));
      setAddImageError(
        `Defina uma quantidade maior que 0 em "Imagem ${zeroCopiesIndex + 1}" antes de adicionar outra imagem.`,
      );
      return;
    }

    setAddImageError(null);
    const newItem = createEmptyItem();
    setItems((prev) => [...prev, newItem]);
    setCopiesInputs((prev) => ({
      ...prev,
      [newItem.id]: String(newItem.copies),
    }));
    setTouchedCopies((prev) => ({ ...prev, [newItem.id]: false }));
  }

  function handleRemoveImage(id: string) {
    setItems((prev) => {
      const nextItems =
        prev.length > 1 ? prev.filter((item) => item.id !== id) : prev;
      if (nextItems.every((item) => item.src.trim() !== "")) {
        setAddImageError(null);
      }
      return nextItems;
    });
    setCopiesInputs((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setTouchedCopies((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function handleImageChange(id: string, nextSrc: string) {
    setItems((prev) => {
      const nextItems = prev.map((item) =>
        item.id === id ? { ...item, src: nextSrc, aspectRatio: 1 } : item,
      );
      if (
        nextSrc.trim() !== "" &&
        nextItems.every((item) => item.src.trim() !== "")
      ) {
        setAddImageError(null);
      }
      return nextItems;
    });
  }

  function handleCopiesInputChange(id: string, rawValue: string) {
    if (!/^\d*$/.test(rawValue)) return;

    if (rawValue === "") {
      setCopiesInputs((prev) => ({ ...prev, [id]: "" }));
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, copies: 0 } : item)),
      );
      return;
    }

    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;

    const clamped = Math.min(MAX_COPIES, Math.max(0, parsed));
    setCopiesInputs((prev) => ({ ...prev, [id]: String(clamped) }));
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, copies: clamped } : item,
      ),
    );

    if (clamped >= 1) {
      setTouchedCopies((prev) => ({ ...prev, [id]: false }));
      setAddImageError((prevErr) => {
        if (!prevErr) return null;
        const hasAnyEmptyImage = items.some((it) => it.src.trim() === "");
        const hasAnyZeroCopies = items.some((it) =>
          it.id === id ? clamped <= 0 : it.copies <= 0,
        );
        return !hasAnyEmptyImage && !hasAnyZeroCopies ? null : prevErr;
      });
    }
  }

  function handleCopiesBlur(id: string) {
    const currentText = copiesInputs[id] ?? "";
    const numericVal = currentText === "" ? 0 : Number(currentText);

    setTouchedCopies((prev) => ({ ...prev, [id]: true }));

    if (currentText === "" || numericVal <= 0) {
      setCopiesInputs((prev) => ({ ...prev, [id]: "0" }));
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, copies: 0 } : item)),
      );
    }
  }

  function handleUnitChange(nextUnit: HeightUnit) {
    if (nextUnit === heightUnit) return;
    const converted =
      nextUnit === "cm"
        ? Number((heightInput / 10).toFixed(1))
        : Math.round(heightInput * 10);
    setHeightUnit(nextUnit);
    setHeightInput(converted > 0 ? converted : nextUnit === "cm" ? 5.5 : 55);
  }

  function handleReset() {
    clearDraft(DRAFT_KEY);
    const resetItems = createInitialItems();
    setItems(resetItems);
    const resetMap: Record<string, string> = {};
    resetItems.forEach((item) => {
      resetMap[item.id] = String(item.copies);
    });
    setCopiesInputs(resetMap);
    setTouchedCopies({});
    setAddImageError(null);
    setHeightInput(DEFAULT_HEIGHT_INPUT);
    setHeightUnit(DEFAULT_HEIGHT_UNIT);
    setGapMm(DEFAULT_GAP_MM);
    setShowCutBorder(DEFAULT_SHOW_CUT_BORDER);
  }

  const safeGap = Math.min(Math.max(gapMm, 0), 20);
  const rawHeightMm = heightUnit === "cm" ? heightInput * 10 : heightInput;

  const validItems = items.filter((item) => item.src.trim() !== "");
  const expandedCopies: ExpandedCopy[] = [];

  validItems.forEach((item, itemIdx) => {
    const count = Math.min(Math.max(item.copies, 0), MAX_COPIES);
    if (count === 0) return;

    const { widthMm, heightMm } = getItemDimensionsMm(
      rawHeightMm,
      item.aspectRatio,
    );

    for (let c = 1; c <= count; c++) {
      expandedCopies.push({
        key: `${item.id}-${c}`,
        src: item.src,
        label: `Imagem ${itemIdx + 1} - Cópia ${c}`,
        widthMm,
        heightMm,
      });
    }
  });

  // Pagina respeitando largura e altura úteis reais de cada figura na grade
  const pages: ExpandedCopy[][] = [];
  let currentPage: ExpandedCopy[] = [];
  let currentRowWidth = 0;
  let currentRowHeight = 0;
  let usedHeight = 0;

  expandedCopies.forEach((copy) => {
    const neededWidthWithGap =
      currentRowWidth === 0
        ? copy.widthMm
        : currentRowWidth + safeGap + copy.widthMm;

    if (neededWidthWithGap > USABLE_WIDTH_MM && currentRowWidth > 0) {
      const nextUsedHeight =
        usedHeight === 0
          ? currentRowHeight
          : usedHeight + safeGap + currentRowHeight;

      if (nextUsedHeight + safeGap + copy.heightMm > USABLE_HEIGHT_MM) {
        pages.push(currentPage);
        currentPage = [copy];
        currentRowWidth = copy.widthMm;
        currentRowHeight = copy.heightMm;
        usedHeight = 0;
      } else {
        usedHeight = nextUsedHeight;
        currentPage.push(copy);
        currentRowWidth = copy.widthMm;
        currentRowHeight = copy.heightMm;
      }
    } else {
      const nextRowHeight = Math.max(currentRowHeight, copy.heightMm);
      const totalHeightIfPlaced =
        usedHeight === 0 ? nextRowHeight : usedHeight + safeGap + nextRowHeight;

      if (totalHeightIfPlaced > USABLE_HEIGHT_MM && currentPage.length > 0) {
        pages.push(currentPage);
        currentPage = [copy];
        currentRowWidth = copy.widthMm;
        currentRowHeight = copy.heightMm;
        usedHeight = 0;
      } else {
        currentPage.push(copy);
        currentRowWidth = neededWidthWithGap;
        currentRowHeight = nextRowHeight;
      }
    }
  });

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  const totalCopies = expandedCopies.length;
  const totalPages = Math.max(1, pages.length);

  const sampleDims = getItemDimensionsMm(
    rawHeightMm,
    validItems[0]?.aspectRatio ?? 1,
  );
  const displaySampleWidth =
    heightUnit === "cm"
      ? `${(sampleDims.widthMm / 10).toFixed(1)} cm`
      : `${sampleDims.widthMm} mm`;

  const gridVarsStyle = {
    "--grid-gap": `${safeGap}mm`,
    "--cut-border": showCutBorder ? "1px dashed var(--border-dashed)" : "none",
    "--cut-padding": showCutBorder ? "2px" : "0px",
  } as React.CSSProperties;

  return (
    <div className={styles.wrapper}>
      <div className="sidebar">
        <h3>Grade de Imagens (A4)</h3>

        <div className={styles.imageList}>
          {items.map((item, idx) => {
            const currentText = copiesInputs[item.id] ?? String(item.copies);
            const hasZeroError =
              Boolean(touchedCopies[item.id]) &&
              (currentText === "" || Number(currentText) <= 0);

            return (
              <div key={item.id} className={styles.imageCard}>
                <div className={styles.imageCardHeader}>
                  <span className={styles.imageCardTitle}>
                    Imagem {idx + 1}
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => handleRemoveImage(item.id)}
                      aria-label={`Remover imagem ${idx + 1}`}
                    >
                      Remover
                    </button>
                  )}
                </div>

                <ImagePickerField
                  label="Arquivo ou link da imagem"
                  value={item.src}
                  onChange={(nextSrc) => handleImageChange(item.id, nextSrc)}
                />

                <div className={`field ${styles.compactField}`}>
                  <label htmlFor={`copies-${item.id}`}>
                    Quantidade de cópias desta imagem
                  </label>
                  <input
                    id={`copies-${item.id}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_COPIES}
                    value={currentText}
                    aria-invalid={hasZeroError}
                    style={
                      hasZeroError
                        ? { borderColor: "var(--accent-danger)" }
                        : undefined
                    }
                    onChange={(e) =>
                      handleCopiesInputChange(item.id, e.target.value)
                    }
                    onBlur={() => handleCopiesBlur(item.id)}
                  />
                  {hasZeroError && (
                    <span
                      role="alert"
                      style={{
                        color: "var(--text-danger)",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                      }}
                    >
                      A quantidade não pode ser 0. Digite pelo menos 1 cópia.
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className={`btn btn-primary ${styles.addImageBtn}`}
          onClick={handleAddImage}
        >
          + Adicionar outra imagem
        </button>

        {addImageError && (
          <div
            role="alert"
            style={{
              color: "var(--text-danger)",
              fontSize: "0.75rem",
              fontWeight: 600,
              marginTop: "0.375rem",
              marginBottom: "0.5rem",
            }}
          >
            {addImageError}
          </div>
        )}

        <div className={styles.dimensionsGrid}>
          <div className="field">
            <label>Altura desejada ({heightUnit})</label>
            <div className={styles.heightRow}>
              <input
                type="number"
                min={heightUnit === "cm" ? 1.5 : 15}
                max={heightUnit === "cm" ? 26.5 : 265}
                step={heightUnit === "cm" ? 0.5 : 1}
                value={heightInput}
                onChange={(e) => setHeightInput(Number(e.target.value))}
                className={styles.heightInput}
              />
              <select
                aria-label="Unidade da altura"
                value={heightUnit}
                onChange={(e) => handleUnitChange(e.target.value as HeightUnit)}
                className={styles.unitSelect}
              >
                <option value="mm">mm</option>
                <option value="cm">cm</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Largura ref. 1ª imagem ({heightUnit})</label>
            <input
              type="text"
              readOnly
              value={displaySampleWidth}
              className={styles.proportionalReadonly}
              disabled
            />
          </div>
        </div>
        <small className={styles.helperText}>
          Cada imagem mantém exatamente a altura escolhida e ajusta sua largura
          conforme a própria proporção, sem cortes nem distorção.
        </small>

        <div className="field">
          <label>Espaço entre imagens (mm)</label>
          <input
            type="number"
            min={0}
            max={20}
            value={gapMm}
            onChange={(e) => setGapMm(Number(e.target.value))}
          />
        </div>

        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={showCutBorder}
            onChange={(e) => setShowCutBorder(e.target.checked)}
          />
          Mostrar linha pontilhada de recorte
        </label>

        <button type="button" className="btn btn-primary" onClick={handleReset}>
          Restaurar padrão
        </button>

        <div className={styles.summaryCard}>
          <div>
            <strong>Altura padrão:</strong> {sampleDims.heightMm} mm (
            {(sampleDims.heightMm / 10).toFixed(1)} cm)
          </div>
          <div>
            <strong>Total de figuras:</strong> {totalCopies}
          </div>
          <div>
            <strong>Total de folhas:</strong> {totalPages} página(s)
          </div>
        </div>
      </div>

      <div className="preview-area">
        {totalCopies === 0 ? (
          <A4Sheet pageNumber={1}>
            <div className={styles.emptyStateBox}>
              Adicione uma ou mais imagens ao lado e defina quantas cópias
              deseja de cada uma para montar a grade automaticamente na folha
              A4.
            </div>
          </A4Sheet>
        ) : (
          pages.map((pageItems, pIdx) => (
            <A4Sheet key={pIdx} pageNumber={pIdx + 1}>
              <div className={styles.repeaterGrid} style={gridVarsStyle}>
                {pageItems.map((copyItem) => (
                  <div
                    key={copyItem.key}
                    className={styles.repeaterCell}
                    style={{
                      width: `${copyItem.widthMm}mm`,
                      height: `${copyItem.heightMm}mm`,
                    }}
                  >
                    <img
                      src={copyItem.src}
                      alt={copyItem.label}
                      className={styles.repeaterImage}
                    />
                  </div>
                ))}
              </div>
            </A4Sheet>
          ))
        )}
      </div>
    </div>
  );
};
