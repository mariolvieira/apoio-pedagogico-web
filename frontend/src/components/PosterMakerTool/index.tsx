import React, { useEffect, useState } from "react";
import styles from "./styles.module.css";
import { clearDraft, loadDraft, saveDraft } from "../../utils/draftStorage";
import { ImagePickerField } from "../ImagePickerField";
import { A4Sheet } from "../A4Sheet";

type HeightUnit = "cm" | "m";

interface PosterTile {
  index: number;
  total: number;
  row: number;
  col: number;
  dataUrl: string;
  widthRatio: number;
  heightRatio: number;
  rightNeighbor?: number;
  bottomNeighbor?: number;
  leftNeighbor?: number;
  topNeighbor?: number;
}

interface PosterSummary {
  heightCm: number;
  widthCm: number;
  cols: number;
  rows: number;
  totalSheets: number;
}

interface PosterMakerDraft {
  imageSrc: string;
  heightInput: string;
  heightUnit: HeightUnit;
  glueMarginMm: number;
}

const DRAFT_KEY = "poster-maker";

const DEFAULT_VALUES: PosterMakerDraft = {
  imageSrc: "",
  heightInput: "80",
  heightUnit: "cm",
  glueMarginMm: 12,
};

const VALID_UNITS: HeightUnit[] = ["cm", "m"];
const VALID_MARGINS = [8, 12, 18];

export const PosterMakerTool: React.FC = () => {
  const [initialDraft] = useState(() => loadDraft<PosterMakerDraft>(DRAFT_KEY));

  const [imageSrc, setImageSrc] = useState<string>(
    typeof initialDraft?.imageSrc === "string"
      ? initialDraft.imageSrc
      : DEFAULT_VALUES.imageSrc,
  );
  const [heightInput, setHeightInput] = useState<string>(
    typeof initialDraft?.heightInput === "string"
      ? initialDraft.heightInput
      : DEFAULT_VALUES.heightInput,
  );
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(
    initialDraft?.heightUnit && VALID_UNITS.includes(initialDraft.heightUnit)
      ? initialDraft.heightUnit
      : DEFAULT_VALUES.heightUnit,
  );
  const [glueMarginMm, setGlueMarginMm] = useState<number>(
    typeof initialDraft?.glueMarginMm === "number" &&
      VALID_MARGINS.includes(initialDraft.glueMarginMm)
      ? initialDraft.glueMarginMm
      : DEFAULT_VALUES.glueMarginMm,
  );
  const [tiles, setTiles] = useState<PosterTile[]>([]);
  const [summary, setSummary] = useState<PosterSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    saveDraft<PosterMakerDraft>(DRAFT_KEY, {
      imageSrc,
      heightInput,
      heightUnit,
      glueMarginMm,
    });
  }, [imageSrc, heightInput, heightUnit, glueMarginMm]);

  useEffect(() => {
    if (!imageSrc) {
      setTiles([]);
      setSummary(null);
      setErrorMsg("");
      return;
    }

    const rawHeight = Number(heightInput.replace(",", "."));
    if (!Number.isFinite(rawHeight) || rawHeight <= 0) {
      setErrorMsg("Informe uma altura maior que zero.");
      setTiles([]);
      setSummary(null);
      return;
    }

    const heightCm = heightUnit === "m" ? rawHeight * 100 : rawHeight;
    if (heightCm < 10 || heightCm > 600) {
      setErrorMsg("Escolha uma altura entre 10 cm e 600 cm (6 m).");
      setTiles([]);
      setSummary(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      if (cancelled) return;
      setErrorMsg("");

      const safeNaturalW = img.naturalWidth || 1;
      const safeNaturalH = img.naturalHeight || 1;
      const imgAspect = safeNaturalW / safeNaturalH;
      const widthCm = heightCm * imgAspect;

      const usableSheetWidthCm = Math.max((210 - glueMarginMm * 2) / 10, 5);
      const usableSheetHeightCm = Math.max((297 - glueMarginMm * 2) / 10, 5);

      const cols = Math.min(
        Math.max(Math.ceil(widthCm / usableSheetWidthCm), 1),
        10,
      );
      const rows = Math.min(
        Math.max(Math.ceil(heightCm / usableSheetHeightCm), 1),
        10,
      );
      const totalSheets = cols * rows;

      setSummary({
        heightCm,
        widthCm,
        cols,
        rows,
        totalSheets,
      });

      const pxPerCmX = safeNaturalW / Math.max(widthCm, 0.1);
      const pxPerCmY = safeNaturalH / Math.max(heightCm, 0.1);
      const generated: PosterTile[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cellStartCmX = c * usableSheetWidthCm;
          const cellEndCmX = (c + 1) * usableSheetWidthCm;
          const cellStartCmY = r * usableSheetHeightCm;
          const cellEndCmY = (r + 1) * usableSheetHeightCm;

          const overlapStartCmX = Math.min(cellStartCmX, widthCm);
          const overlapEndCmX = Math.min(cellEndCmX, widthCm);
          const overlapStartCmY = Math.min(cellStartCmY, heightCm);
          const overlapEndCmY = Math.min(cellEndCmY, heightCm);

          const tileWidthCm = Math.max(overlapEndCmX - overlapStartCmX, 0);
          const tileHeightCm = Math.max(overlapEndCmY - overlapStartCmY, 0);

          const hasImage = tileWidthCm > 0 && tileHeightCm > 0;
          const widthRatio = Math.min(
            Math.max(tileWidthCm / usableSheetWidthCm, 0),
            1,
          );
          const heightRatio = Math.min(
            Math.max(tileHeightCm / usableSheetHeightCm, 0),
            1,
          );

          let dataUrl = "";
          if (hasImage) {
            const srcX = overlapStartCmX * pxPerCmX;
            const srcY = overlapStartCmY * pxPerCmY;
            const srcW = tileWidthCm * pxPerCmX;
            const srcH = tileHeightCm * pxPerCmY;

            const tileCanvas = document.createElement("canvas");
            tileCanvas.width = Math.max(Math.round(srcW), 1);
            tileCanvas.height = Math.max(Math.round(srcH), 1);

            const tCtx = tileCanvas.getContext("2d");
            if (tCtx) {
              tCtx.drawImage(
                img,
                srcX,
                srcY,
                srcW,
                srcH,
                0,
                0,
                tileCanvas.width,
                tileCanvas.height,
              );
            }
            dataUrl = tileCanvas.toDataURL("image/png");
          }

          const index = r * cols + c + 1;
          generated.push({
            index,
            total: totalSheets,
            row: r + 1,
            col: c + 1,
            dataUrl,
            widthRatio,
            heightRatio,
            rightNeighbor: c + 1 < cols ? index + 1 : undefined,
            bottomNeighbor: r + 1 < rows ? index + cols : undefined,
            leftNeighbor: c > 0 ? index - 1 : undefined,
            topNeighbor: r > 0 ? index - cols : undefined,
          });
        }
      }

      setTiles(generated);
    };

    img.onerror = () => {
      if (!cancelled) {
        setErrorMsg(
          "Não foi possível fatiar esta URL diretamente (bloqueio CORS do site). Baixe a imagem no PC/celular e selecione pelo botão de arquivo.",
        );
        setTiles([]);
        setSummary(null);
      }
    };

    img.src = imageSrc;
    return () => {
      cancelled = true;
    };
  }, [imageSrc, heightInput, heightUnit, glueMarginMm]);

  function handleReset() {
    clearDraft(DRAFT_KEY);
    setImageSrc(DEFAULT_VALUES.imageSrc);
    setHeightInput(DEFAULT_VALUES.heightInput);
    setHeightUnit(DEFAULT_VALUES.heightUnit);
    setGlueMarginMm(DEFAULT_VALUES.glueMarginMm);
    setTiles([]);
    setSummary(null);
    setErrorMsg("");
  }

  const marginFontSizePx = Math.max(7.5, Math.min(10, glueMarginMm * 0.72));

  const gridFrameStyle = {
    "--glue-margin": `${glueMarginMm}mm`,
    "--margin-font-size": `${marginFontSizePx}px`,
  } as React.CSSProperties;

  return (
    <div className={styles.wrapper}>
      <div className="sidebar">
        <h3>Gerador de Pôster em Folhas A4</h3>

        <ImagePickerField
          label="Imagem do pôster (PC, celular ou link)"
          value={imageSrc}
          onChange={setImageSrc}
        />

        <div className="field">
          <label>Altura desejada do pôster</label>
          <div className={styles.heightRow}>
            <input
              type="number"
              min={1}
              step={heightUnit === "m" ? 0.1 : 1}
              value={heightInput}
              onChange={(e) => setHeightInput(e.target.value)}
              className={styles.heightInput}
            />
            <select
              value={heightUnit}
              onChange={(e) => setHeightUnit(e.target.value as HeightUnit)}
              className={styles.unitSelect}
            >
              <option value="cm">cm</option>
              <option value="m">m</option>
            </select>
          </div>
          <small className={styles.helperText}>
            Largura calculada automaticamente pela proporção real da imagem (sem
            distorcer).
          </small>
        </div>

        <div className="field">
          <label>Margem uniforme nas 4 bordas (mm)</label>
          <select
            value={glueMarginMm}
            onChange={(e) => setGlueMarginMm(Number(e.target.value))}
          >
            <option value={8}>8 mm (0,8 cm — margem fina)</option>
            <option value={12}>12 mm (1,2 cm — recomendado)</option>
            <option value={18}>18 mm (1,8 cm — aba larga)</option>
          </select>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleReset}>
          Restaurar padrão
        </button>

        {summary && (
          <div className={styles.summaryBox}>
            <div>
              <strong>Folhas A4 necessárias:</strong> {summary.totalSheets}{" "}
              folha(s) ({summary.rows} linha(s) × {summary.cols} coluna(s))
            </div>
            <div>
              <strong>Altura escolhida:</strong> {summary.heightCm.toFixed(1)}{" "}
              cm ({(summary.heightCm / 100).toFixed(2)} m)
            </div>
            <div>
              <strong>Largura proporcional:</strong>{" "}
              {summary.widthCm.toFixed(1)} cm (
              {(summary.widthCm / 100).toFixed(2)} m)
            </div>
          </div>
        )}

        {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}
      </div>

      <div className="preview-area">
        {tiles.length === 0 ? (
          <A4Sheet pageNumber={1} className="poster-sheet">
            <div className={styles.emptyStateBox}>
              Escolha uma imagem e informe a altura em centímetros ou metros
              para calcular a largura proporcional, a quantidade de folhas A4 e
              gerar as guias de colagem.
            </div>
          </A4Sheet>
        ) : (
          tiles.map((tile) => {
            const topStyle = {
              "--top-margin-color": tile.topNeighbor
                ? "var(--accent-primary)"
                : "var(--text-main)",
            } as React.CSSProperties;

            const leftStyle = {
              "--left-margin-color": tile.leftNeighbor
                ? "var(--accent-primary)"
                : "var(--text-subtle)",
            } as React.CSSProperties;

            const rightStyle = {
              "--right-margin-color": tile.rightNeighbor
                ? "var(--accent-danger)"
                : "var(--text-subtle)",
            } as React.CSSProperties;

            const bottomStyle = {
              "--bottom-margin-color": tile.bottomNeighbor
                ? "var(--accent-danger)"
                : "var(--text-muted)",
            } as React.CSSProperties;

            const imageStyle = {
              "--tile-w": `${tile.widthRatio * 100}%`,
              "--tile-h": `${tile.heightRatio * 100}%`,
            } as React.CSSProperties;

            return (
              <A4Sheet
                key={tile.index}
                pageNumber={tile.index}
                className="poster-sheet"
              >
                <div className={styles.posterGridFrame} style={gridFrameStyle}>
                  <div />

                  <div className={styles.marginTop} style={topStyle}>
                    <span>
                      FOLHA {tile.index}/{tile.total} (L{tile.row}·C{tile.col})
                    </span>
                    <span>
                      {tile.topNeighbor
                        ? `↑ Colar sob Folha ${tile.topNeighbor}`
                        : "Topo"}
                    </span>
                  </div>

                  <div />

                  <div className={styles.marginLeft} style={leftStyle}>
                    <span>
                      {tile.leftNeighbor
                        ? `← Colar na Folha ${tile.leftNeighbor} (F${tile.index})`
                        : `Folha ${tile.index}`}
                    </span>
                  </div>

                  <div className={styles.contentBox}>
                    {tile.dataUrl ? (
                      <img
                        src={tile.dataUrl}
                        alt={`Parte ${tile.index} do pôster`}
                        className={styles.tileImage}
                        style={imageStyle}
                      />
                    ) : (
                      <span className={styles.overflowLabel}>
                        Margem excedente da grade
                      </span>
                    )}
                  </div>

                  <div className={styles.marginRight} style={rightStyle}>
                    <span>
                      {tile.rightNeighbor
                        ? `Aba → Folha ${tile.rightNeighbor} (F${tile.index})`
                        : `Folha ${tile.index}`}
                    </span>
                  </div>

                  <div />

                  <div className={styles.marginBottom} style={bottomStyle}>
                    <span>Folha #{tile.index}</span>
                    <span>
                      {tile.bottomNeighbor
                        ? `↓ Aba: sobrepor Folha ${tile.bottomNeighbor}`
                        : "Base"}
                    </span>
                  </div>

                  <div />
                </div>
              </A4Sheet>
            );
          })
        )}
      </div>
    </div>
  );
};
