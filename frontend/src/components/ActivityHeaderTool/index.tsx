import React, { useEffect, useRef, useState } from "react";
import { A4Sheet } from "../A4Sheet";
import { clearDraft, loadDraft, saveDraft } from "../../utils/draftStorage";
import styles from "./styles.module.css";

type LayoutKind = "linhas" | "desenho" | "colunas";

interface ActivityHeaderDraft {
  school: string;
  className: string;
  date: string;
  objective: string;
  layoutKind: LayoutKind;
}

const DRAFT_KEY = "activity-header";

const DEFAULT_VALUES: ActivityHeaderDraft = {
  school: "Escola Municipal Monteiro Lobato",
  className: "2º Ano A",
  date: "24/11/2026",
  objective:
    "EF02LP02 — Segmentar palavras em sílabas e identificar padrões sonoros.",
  layoutKind: "linhas",
};

const VALID_LAYOUTS: LayoutKind[] = ["linhas", "desenho", "colunas"];

const LINE_HEIGHT_PX = 4;
const LINE_GAP_PX = 26;
const LINE_STEP_PX = LINE_HEIGHT_PX + LINE_GAP_PX; // 30px por linha (linha + espaço)
const SKIPPED_TOP_LINES = 2; // pula o espaço de 2 linhas após o cabeçalho
const MAX_LINES = 60;

export const ActivityHeaderTool: React.FC = () => {
  const [initialDraft] = useState(() =>
    loadDraft<ActivityHeaderDraft>(DRAFT_KEY),
  );

  const [school, setSchool] = useState(
    typeof initialDraft?.school === "string"
      ? initialDraft.school
      : DEFAULT_VALUES.school,
  );
  const [className, setClassName] = useState(
    typeof initialDraft?.className === "string"
      ? initialDraft.className
      : DEFAULT_VALUES.className,
  );
  const [date, setDate] = useState(
    typeof initialDraft?.date === "string"
      ? initialDraft.date
      : DEFAULT_VALUES.date,
  );
  const [objective, setObjective] = useState(
    typeof initialDraft?.objective === "string"
      ? initialDraft.objective
      : DEFAULT_VALUES.objective,
  );
  const [layoutKind, setLayoutKind] = useState<LayoutKind>(
    initialDraft?.layoutKind && VALID_LAYOUTS.includes(initialDraft.layoutKind)
      ? initialDraft.layoutKind
      : DEFAULT_VALUES.layoutKind,
  );
  const [linesCount, setLinesCount] = useState<number>(22);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  const topOffsetPx = 12 + SKIPPED_TOP_LINES * LINE_STEP_PX;

  useEffect(() => {
    saveDraft<ActivityHeaderDraft>(DRAFT_KEY, {
      school,
      className,
      date,
      objective,
      layoutKind,
    });
  }, [school, className, date, objective, layoutKind]);

  const handleReset = () => {
    clearDraft(DRAFT_KEY);
    setSchool(DEFAULT_VALUES.school);
    setClassName(DEFAULT_VALUES.className);
    setDate(DEFAULT_VALUES.date);
    setObjective(DEFAULT_VALUES.objective);
    setLayoutKind(DEFAULT_VALUES.layoutKind);
  };

  useEffect(() => {
    if (layoutKind !== "linhas") return;

    let rafId = 0;

    const computeLines = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const wrapperEl = wrapperRef.current;
        const headerEl = headerRef.current;
        if (!wrapperEl || !headerEl) return;

        const sheetEl =
          wrapperEl.closest(".app-shell")?.querySelector(".a4-sheet") ??
          document.querySelector(".a4-sheet");

        if (!(sheetEl instanceof HTMLElement)) return;

        const totalSheetHeightPx = sheetEl.offsetHeight;
        const computedSheet = window.getComputedStyle(sheetEl);
        const paddingTopPx = parseFloat(computedSheet.paddingTop) || 0;
        const paddingBottomPx = parseFloat(computedSheet.paddingBottom) || 0;

        const rectSheet = sheetEl.getBoundingClientRect();
        const scaleY =
          totalSheetHeightPx > 0 && rectSheet.height > 0
            ? rectSheet.height / totalSheetHeightPx
            : 1;

        const headerHeightPx = headerEl.getBoundingClientRect().height / scaleY;

        const footerEl = sheetEl.querySelector(".sheet-footer");
        const footerHeightPx =
          footerEl instanceof HTMLElement
            ? footerEl.getBoundingClientRect().height / scaleY
            : 20;

        const headerMarginBottomPx = 14;

        const availableHeight =
          totalSheetHeightPx -
          paddingTopPx -
          paddingBottomPx -
          headerHeightPx -
          headerMarginBottomPx -
          topOffsetPx -
          footerHeightPx;

        if (availableHeight <= LINE_HEIGHT_PX) return;

        const nextCount = Math.min(
          MAX_LINES,
          Math.max(
            1,
            Math.floor((availableHeight + LINE_GAP_PX) / LINE_STEP_PX),
          ),
        );

        setLinesCount((prev) => (prev === nextCount ? prev : nextCount));
      });
    };

    computeLines();

    const headerTarget = headerRef.current;
    const headerObserver = new ResizeObserver(() => {
      computeLines();
    });

    if (headerTarget) {
      headerObserver.observe(headerTarget);
    }

    window.addEventListener("resize", computeLines);

    return () => {
      cancelAnimationFrame(rafId);
      if (headerTarget) {
        headerObserver.unobserve(headerTarget);
      }
      headerObserver.disconnect();
      window.removeEventListener("resize", computeLines);
    };
  }, [layoutKind, school, className, date, objective, topOffsetPx]);

  const linesStyle = {
    "--line-height": `${LINE_HEIGHT_PX}px`,
    "--line-gap": `${LINE_GAP_PX}px`,
    "--lines-top-offset": `${topOffsetPx}px`,
  } as React.CSSProperties;

  return (
    <div ref={wrapperRef} className={styles.wrapper}>
      <div className="sidebar">
        <h3>Cabeçalho e Folha de Atividade</h3>
        <div className="field">
          <label>Nome da instituição</label>
          <input value={school} onChange={(e) => setSchool(e.target.value)} />
        </div>
        <div className="field">
          <label>Turma</label>
          <input
            value={className}
            onChange={(e) => setClassName(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Data</label>
          <input value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label>Objetivo / BNCC</label>
          <textarea
            rows={3}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Tipo de pauta</label>
          <select
            value={layoutKind}
            onChange={(e) => setLayoutKind(e.target.value as LayoutKind)}
          >
            <option value="linhas">Linhas para escrita</option>
            <option value="desenho">Quadro para desenho livre</option>
            <option value="colunas">Colunas comparativas</option>
          </select>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleReset}>
          Restaurar padrão
        </button>
      </div>

      <div className="preview-area">
        <A4Sheet pageNumber={1}>
          <header ref={headerRef} className={styles.headerBox}>
            <div className={styles.schoolTitle}>{school}</div>
            <div className={styles.metaRow}>
              <span>Aluno(a): _______________________________</span>
              <span>Turma: {className}</span>
              <span>Data: {date}</span>
            </div>
            <div className={styles.objectiveRow}>
              <strong>Objetivo:</strong> {objective}
            </div>
          </header>

          {layoutKind === "linhas" && (
            <div className={styles.linesArea} style={linesStyle}>
              {Array.from({ length: linesCount }).map((_, idx) => (
                <div key={idx} className={styles.writingLine} />
              ))}
            </div>
          )}

          {layoutKind === "desenho" && (
            <div className={styles.drawingArea}>
              Espaço reservado para desenho
            </div>
          )}

          {layoutKind === "colunas" && (
            <div className={styles.columnsArea}>
              <div className={styles.columnBox}>
                <strong>Coluna A</strong>
              </div>
              <div className={styles.columnBox}>
                <strong>Coluna B</strong>
              </div>
            </div>
          )}
        </A4Sheet>
      </div>
    </div>
  );
};
