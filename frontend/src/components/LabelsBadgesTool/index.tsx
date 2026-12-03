import React, { useEffect, useState } from "react";
import styles from "./styles.module.css";
import { clearDraft, loadDraft, saveDraft } from "../../utils/draftStorage";
import { A4Sheet } from "../A4Sheet";

type LabelMode = "mesa" | "caderno" | "cracha";
type TableLabelSize = "pequena" | "media" | "grande" | "nome-inteiro";
type HeightUnit = "mm" | "cm";
type BorderStyleType = "solid" | "dashed" | "dotted" | "double" | "none";

interface LabelsBadgesDraft {
  schoolName: string;
  classroom: string;
  mode: LabelMode;
  tableSize: TableLabelSize;
  tableNameOnlyHeightValue: number;
  tableNameOnlyHeightUnit: HeightUnit;
  zeroGapRounded: boolean;
  labelGapMm: number;
  borderStyle: BorderStyleType;
  borderWidth: number;
  borderColor: string;
  schoolColor: string;
  studentNameColor: string;
  classroomColor: string;
  namesText: string;
}

const DRAFT_KEY = "labels-badges";

// Altura útil aproximada de uma folha A4 (297mm - 20mm margens/padding - ~9mm rodapé)
const USABLE_SHEET_HEIGHT_MM = 268;
// Intervalo pedido para a etiqueta de mesa no modo apenas nome: 20 mm (2 cm) a 30 mm (3 cm)
const MIN_NAME_ONLY_HEIGHT_MM = 20;
const MAX_NAME_ONLY_HEIGHT_MM = 30;
// Espessura mínima para que as duas linhas da borda dupla fiquem bem visíveis
const MIN_DOUBLE_BORDER_WIDTH = 4;
// Distância padrão e máxima entre etiquetas (em mm)
const MIN_LABEL_GAP_MM = 0;
const MAX_LABEL_GAP_MM = 3.5;
const LABEL_GAP_PRESETS_MM = [0, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];

const DEFAULT_VALUES: LabelsBadgesDraft = {
  schoolName: "EMEI Sol Nascente",
  classroom: "Maternal II - Manhã",
  mode: "cracha",
  tableSize: "media",
  tableNameOnlyHeightValue: 2.5,
  tableNameOnlyHeightUnit: "cm",
  zeroGapRounded: false,
  labelGapMm: MAX_LABEL_GAP_MM,
  borderStyle: "dashed",
  borderWidth: 2,
  borderColor: "#000000",
  schoolColor: "#475569",
  studentNameColor: "#0f172a",
  classroomColor: "#2563eb",
  namesText: "",
};

const VALID_MODES: LabelMode[] = ["mesa", "caderno", "cracha"];
const VALID_TABLE_SIZES: TableLabelSize[] = [
  "pequena",
  "media",
  "grande",
  "nome-inteiro",
];
const VALID_HEIGHT_UNITS: HeightUnit[] = ["mm", "cm"];
const VALID_BORDER_STYLES: BorderStyleType[] = [
  "solid",
  "dashed",
  "dotted",
  "double",
  "none",
];

function clampLabelGapMm(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_VALUES.labelGapMm;
  }
  const clamped = Math.min(MAX_LABEL_GAP_MM, Math.max(MIN_LABEL_GAP_MM, value));
  return Number(clamped.toFixed(2));
}

function getMinBorderWidth(style: BorderStyleType): number {
  return style === "double" ? MIN_DOUBLE_BORDER_WIDTH : 1;
}

function getMaxBorderWidth(isZeroGap: boolean, style: BorderStyleType): number {
  if (style === "double") {
    return Math.max(MIN_DOUBLE_BORDER_WIDTH, isZeroGap ? 4 : 8);
  }
  return isZeroGap ? 3 : 8;
}

function clampBorderWidth(
  value: number,
  style: BorderStyleType,
  isZeroGap: boolean,
): number {
  const minW = getMinBorderWidth(style);
  const maxW = getMaxBorderWidth(isZeroGap, style);
  if (!Number.isFinite(value)) {
    return Math.min(maxW, Math.max(minW, DEFAULT_VALUES.borderWidth));
  }
  return Math.min(maxW, Math.max(minW, Math.round(value)));
}

function toMm(value: number, unit: HeightUnit): number {
  return unit === "cm" ? value * 10 : value;
}

function fromMm(mm: number, unit: HeightUnit): number {
  const converted = unit === "cm" ? mm / 10 : mm;
  return Number(converted.toFixed(unit === "cm" ? 2 : 1));
}

function clampNameOnlyHeightMm(value: number, unit: HeightUnit): number {
  if (!Number.isFinite(value)) {
    return toMm(
      DEFAULT_VALUES.tableNameOnlyHeightValue,
      DEFAULT_VALUES.tableNameOnlyHeightUnit,
    );
  }
  const mm = toMm(value, unit);
  return Math.min(
    MAX_NAME_ONLY_HEIGHT_MM,
    Math.max(MIN_NAME_ONLY_HEIGHT_MM, mm),
  );
}

function getLabelMetrics(
  mode: LabelMode,
  tableSize: TableLabelSize,
  tableNameOnlyHeightValue: number,
  tableNameOnlyHeightUnit: HeightUnit,
  labelGapMm: number,
): {
  cols: number;
  heightMm: number;
  gapMm: number;
  perSheet: number;
  nameOnly: boolean;
  fontSizeMm?: number;
} {
  const gapMm = clampLabelGapMm(labelGapMm);

  if (mode === "mesa" && tableSize === "nome-inteiro") {
    const clampedHeightMm = clampNameOnlyHeightMm(
      tableNameOnlyHeightValue,
      tableNameOnlyHeightUnit,
    );
    // Desconta padding vertical de 14px em cima e 14px embaixo (~7.41mm no total) e borda (~1.5mm)
    const verticalChromeMm = 14 * 2 * 0.264583 + 1.5;
    const availableTextHeightMm = Math.max(
      4,
      clampedHeightMm - verticalChromeMm,
    );
    const fontSizeMm = Number((availableTextHeightMm / 1.15).toFixed(2));

    const rowsPerSheet = Math.max(
      1,
      Math.floor((USABLE_SHEET_HEIGHT_MM + gapMm) / (clampedHeightMm + gapMm)),
    );

    return {
      cols: 1,
      heightMm: Number(clampedHeightMm.toFixed(1)),
      gapMm,
      perSheet: rowsPerSheet,
      nameOnly: true,
      fontSizeMm,
    };
  }

  const cols = mode === "caderno" ? 3 : 2;
  let heightMm = 64;

  if (mode === "caderno" || mode === "cracha") {
    heightMm = 44;
  } else if (mode === "mesa") {
    switch (tableSize) {
      case "pequena":
        heightMm = 48;
        break;
      case "grande":
        heightMm = 86;
        break;
      case "media":
      default:
        heightMm = 64;
        break;
    }
  }

  const rowsPerSheet = Math.max(
    1,
    Math.floor((USABLE_SHEET_HEIGHT_MM + gapMm) / (heightMm + gapMm)),
  );

  return {
    cols,
    heightMm,
    gapMm,
    perSheet: cols * rowsPerSheet,
    nameOnly: false,
  };
}

export const LabelsBadgesTool: React.FC = () => {
  const [initialDraft] = useState(() =>
    loadDraft<LabelsBadgesDraft>(DRAFT_KEY),
  );

  const initialZeroGapRounded =
    typeof initialDraft?.zeroGapRounded === "boolean"
      ? initialDraft.zeroGapRounded
      : DEFAULT_VALUES.zeroGapRounded;

  const initialLabelGapMm =
    typeof initialDraft?.labelGapMm === "number"
      ? clampLabelGapMm(initialDraft.labelGapMm)
      : DEFAULT_VALUES.labelGapMm;

  const initialIsZeroGap = initialLabelGapMm === 0;

  const initialBorderStyle: BorderStyleType =
    initialDraft?.borderStyle &&
    VALID_BORDER_STYLES.includes(initialDraft.borderStyle)
      ? initialDraft.borderStyle
      : DEFAULT_VALUES.borderStyle;

  const initialHeightUnit: HeightUnit =
    initialDraft?.tableNameOnlyHeightUnit &&
    VALID_HEIGHT_UNITS.includes(initialDraft.tableNameOnlyHeightUnit)
      ? initialDraft.tableNameOnlyHeightUnit
      : DEFAULT_VALUES.tableNameOnlyHeightUnit;

  const initialHeightMm =
    typeof initialDraft?.tableNameOnlyHeightValue === "number" &&
    Number.isFinite(initialDraft.tableNameOnlyHeightValue)
      ? clampNameOnlyHeightMm(
          initialDraft.tableNameOnlyHeightValue,
          initialHeightUnit,
        )
      : toMm(
          DEFAULT_VALUES.tableNameOnlyHeightValue,
          DEFAULT_VALUES.tableNameOnlyHeightUnit,
        );

  const initialBorderWidth =
    typeof initialDraft?.borderWidth === "number"
      ? clampBorderWidth(
          initialDraft.borderWidth,
          initialBorderStyle,
          initialIsZeroGap,
        )
      : clampBorderWidth(
          DEFAULT_VALUES.borderWidth,
          initialBorderStyle,
          initialIsZeroGap,
        );

  const [schoolName, setSchoolName] = useState(
    typeof initialDraft?.schoolName === "string"
      ? initialDraft.schoolName
      : DEFAULT_VALUES.schoolName,
  );
  const [classroom, setClassroom] = useState(
    typeof initialDraft?.classroom === "string"
      ? initialDraft.classroom
      : DEFAULT_VALUES.classroom,
  );
  const [mode, setMode] = useState<LabelMode>(
    initialDraft?.mode && VALID_MODES.includes(initialDraft.mode)
      ? initialDraft.mode
      : DEFAULT_VALUES.mode,
  );
  const [tableSize, setTableSize] = useState<TableLabelSize>(
    initialDraft?.tableSize &&
      VALID_TABLE_SIZES.includes(initialDraft.tableSize)
      ? initialDraft.tableSize
      : DEFAULT_VALUES.tableSize,
  );
  const [tableNameOnlyHeightUnit, setTableNameOnlyHeightUnit] =
    useState<HeightUnit>(initialHeightUnit);
  const [tableNameOnlyHeightValue, setTableNameOnlyHeightValue] =
    useState<number>(fromMm(initialHeightMm, initialHeightUnit));
  const [zeroGapRounded, setZeroGapRounded] = useState<boolean>(
    initialZeroGapRounded,
  );
  const [labelGapMm, setLabelGapMm] = useState<number>(initialLabelGapMm);
  const [labelGapInput, setLabelGapInput] = useState<string>(
    String(initialLabelGapMm),
  );
  const [borderStyle, setBorderStyle] =
    useState<BorderStyleType>(initialBorderStyle);
  const [borderWidth, setBorderWidth] = useState<number>(initialBorderWidth);
  const [borderWidthInput, setBorderWidthInput] = useState<string>(
    String(initialBorderWidth),
  );
  const [borderColor, setBorderColor] = useState(
    typeof initialDraft?.borderColor === "string"
      ? initialDraft.borderColor
      : DEFAULT_VALUES.borderColor,
  );
  const [schoolColor, setSchoolColor] = useState(
    typeof initialDraft?.schoolColor === "string"
      ? initialDraft.schoolColor
      : DEFAULT_VALUES.schoolColor,
  );
  const [studentNameColor, setStudentNameColor] = useState(
    typeof initialDraft?.studentNameColor === "string"
      ? initialDraft.studentNameColor
      : DEFAULT_VALUES.studentNameColor,
  );
  const [classroomColor, setClassroomColor] = useState(
    typeof initialDraft?.classroomColor === "string"
      ? initialDraft.classroomColor
      : DEFAULT_VALUES.classroomColor,
  );
  const [namesText, setNamesText] = useState(
    typeof initialDraft?.namesText === "string"
      ? initialDraft.namesText
      : DEFAULT_VALUES.namesText,
  );

  const normalizedGapMm = clampLabelGapMm(labelGapMm);
  const isZeroGap = normalizedGapMm === 0;
  const minBorderWidth = getMinBorderWidth(borderStyle);
  const maxBorderWidth = getMaxBorderWidth(isZeroGap, borderStyle);

  useEffect(() => {
    setBorderWidth((prev) => {
      const clamped = clampBorderWidth(prev, borderStyle, isZeroGap);
      setBorderWidthInput(String(clamped));
      return clamped;
    });
  }, [borderStyle, isZeroGap]);

  function handleLabelGapInputChange(rawValue: string) {
    const normalizedDot = rawValue.replace(",", ".");
    if (!/^\d*([.]\d{0,2})?$/.test(normalizedDot)) return;
    setLabelGapInput(normalizedDot);

    if (normalizedDot === "" || normalizedDot === ".") return;
    const parsed = Number(normalizedDot);
    if (!Number.isFinite(parsed)) return;

    if (parsed > MAX_LABEL_GAP_MM) {
      setLabelGapMm(MAX_LABEL_GAP_MM);
      setLabelGapInput(String(MAX_LABEL_GAP_MM));
    } else {
      setLabelGapMm(parsed);
    }
  }

  function handleLabelGapBlur() {
    const parsed =
      labelGapInput === "" || labelGapInput === "."
        ? DEFAULT_VALUES.labelGapMm
        : Number(labelGapInput);
    const clamped = clampLabelGapMm(parsed);
    setLabelGapMm(clamped);
    setLabelGapInput(String(clamped));
  }

  function handleBorderStyleChange(nextStyle: BorderStyleType) {
    setBorderStyle(nextStyle);
    setBorderWidth((prev) => {
      const clamped = clampBorderWidth(prev, nextStyle, isZeroGap);
      setBorderWidthInput(String(clamped));
      return clamped;
    });
  }

  function handleBorderWidthInputChange(rawValue: string) {
    if (!/^\d*$/.test(rawValue)) return;
    setBorderWidthInput(rawValue);

    if (rawValue === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;

    const maxW = getMaxBorderWidth(isZeroGap, borderStyle);
    if (parsed > maxW) {
      setBorderWidth(maxW);
      setBorderWidthInput(String(maxW));
    } else {
      setBorderWidth(parsed);
    }
  }

  function handleBorderWidthBlur() {
    const parsed =
      borderWidthInput === "" ? minBorderWidth : Number(borderWidthInput);
    const clamped = clampBorderWidth(parsed, borderStyle, isZeroGap);
    setBorderWidth(clamped);
    setBorderWidthInput(String(clamped));
  }

  function handleHeightUnitChange(nextUnit: HeightUnit) {
    if (nextUnit === tableNameOnlyHeightUnit) return;
    const currentMm = clampNameOnlyHeightMm(
      tableNameOnlyHeightValue,
      tableNameOnlyHeightUnit,
    );
    setTableNameOnlyHeightUnit(nextUnit);
    setTableNameOnlyHeightValue(fromMm(currentMm, nextUnit));
  }

  useEffect(() => {
    const normalizedWidth = clampBorderWidth(
      borderWidth,
      borderStyle,
      isZeroGap,
    );

    const normalizedHeightMm = clampNameOnlyHeightMm(
      tableNameOnlyHeightValue,
      tableNameOnlyHeightUnit,
    );
    const normalizedHeightValue = fromMm(
      normalizedHeightMm,
      tableNameOnlyHeightUnit,
    );

    saveDraft<LabelsBadgesDraft>(DRAFT_KEY, {
      schoolName,
      classroom,
      mode,
      tableSize,
      tableNameOnlyHeightValue: normalizedHeightValue,
      tableNameOnlyHeightUnit,
      zeroGapRounded,
      labelGapMm: normalizedGapMm,
      borderStyle,
      borderWidth: normalizedWidth,
      borderColor,
      schoolColor,
      studentNameColor,
      classroomColor,
      namesText,
    });
  }, [
    schoolName,
    classroom,
    mode,
    tableSize,
    tableNameOnlyHeightValue,
    tableNameOnlyHeightUnit,
    zeroGapRounded,
    normalizedGapMm,
    borderStyle,
    borderWidth,
    isZeroGap,
    borderColor,
    schoolColor,
    studentNameColor,
    classroomColor,
    namesText,
  ]);

  function handleReset() {
    clearDraft(DRAFT_KEY);
    const resetIsZeroGap = DEFAULT_VALUES.labelGapMm === 0;
    const resetWidth = clampBorderWidth(
      DEFAULT_VALUES.borderWidth,
      DEFAULT_VALUES.borderStyle,
      resetIsZeroGap,
    );
    setSchoolName(DEFAULT_VALUES.schoolName);
    setClassroom(DEFAULT_VALUES.classroom);
    setMode(DEFAULT_VALUES.mode);
    setTableSize(DEFAULT_VALUES.tableSize);
    setTableNameOnlyHeightUnit(DEFAULT_VALUES.tableNameOnlyHeightUnit);
    setTableNameOnlyHeightValue(DEFAULT_VALUES.tableNameOnlyHeightValue);
    setZeroGapRounded(DEFAULT_VALUES.zeroGapRounded);
    setLabelGapMm(DEFAULT_VALUES.labelGapMm);
    setLabelGapInput(String(DEFAULT_VALUES.labelGapMm));
    setBorderStyle(DEFAULT_VALUES.borderStyle);
    setBorderWidth(resetWidth);
    setBorderWidthInput(String(resetWidth));
    setBorderColor(DEFAULT_VALUES.borderColor);
    setSchoolColor(DEFAULT_VALUES.schoolColor);
    setStudentNameColor(DEFAULT_VALUES.studentNameColor);
    setClassroomColor(DEFAULT_VALUES.classroomColor);
    setNamesText(DEFAULT_VALUES.namesText);
  }

  const students = namesText
    .split("\n")
    .map((n) => n.trim())
    .filter(Boolean);

  const safeBorderWidth = clampBorderWidth(borderWidth, borderStyle, isZeroGap);

  const metrics = getLabelMetrics(
    mode,
    tableSize,
    tableNameOnlyHeightValue,
    tableNameOnlyHeightUnit,
    normalizedGapMm,
  );

  const borderRadiusValue = isZeroGap
    ? zeroGapRounded
      ? "8px"
      : "0px"
    : "8px";

  const maxInputHeight = fromMm(
    MAX_NAME_ONLY_HEIGHT_MM,
    tableNameOnlyHeightUnit,
  );
  const minInputHeight = fromMm(
    MIN_NAME_ONLY_HEIGHT_MM,
    tableNameOnlyHeightUnit,
  );
  const stepInputHeight = tableNameOnlyHeightUnit === "cm" ? 0.1 : 1;

  const sheets: string[][] = [];
  if (students.length === 0) {
    sheets.push([]);
  } else {
    for (let i = 0; i < students.length; i += metrics.perSheet) {
      sheets.push(students.slice(i, i + metrics.perSheet));
    }
  }

  const gridStyle = {
    "--label-cols": String(metrics.cols),
    "--label-gap": `${metrics.gapMm}mm`,
  } as React.CSSProperties;

  const cellStyle = {
    "--label-border-style": borderStyle,
    "--label-border-width": `${safeBorderWidth}px`,
    "--label-border-color": borderColor,
    "--label-radius": borderRadiusValue,
    "--label-school-color": schoolColor,
    "--label-student-color": studentNameColor,
    "--label-classroom-color": classroomColor,
    "--label-height": `${metrics.heightMm}mm`,
    ...(metrics.fontSizeMm
      ? { "--label-student-font-size": `${metrics.fontSizeMm}mm` }
      : {}),
  } as React.CSSProperties;

  return (
    <div className={styles.wrapper}>
      <div className="sidebar">
        <h3>Etiquetas e Crachás de Turma</h3>

        <div className="field">
          <label>
            Lista de alunos (Digite um por linha e escolha o tipo de etiqueta)
          </label>
          <textarea
            rows={7}
            value={namesText}
            onChange={(e) => setNamesText(e.target.value)}
            placeholder={`Ex:\nAna Clara\nLucas Gabriel\nPedro Henrique\nSofia Vitória\nMiguel Ângelo\nHelena Maria`}
          />
        </div>

        <div className="field">
          <label>Escola / Creche</label>
          <input
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            disabled={metrics.nameOnly}
          />
        </div>

        <div className="field">
          <label>Turma</label>
          <input
            value={classroom}
            onChange={(e) => setClassroom(e.target.value)}
            disabled={metrics.nameOnly}
          />
        </div>

        <div className="field">
          <label>Tipo de impressão</label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as LabelMode)}
          >
            <option value="cracha">Crachá de Identificação</option>
            <option value="mesa">Etiqueta de Mesa</option>
            <option value="caderno">Etiqueta de Caderno / Mochila</option>
          </select>
        </div>

        {mode === "mesa" && (
          <>
            <div className="field">
              <label htmlFor="label-table-size">
                Tamanho da etiqueta de mesa
              </label>
              <select
                id="label-table-size"
                value={tableSize}
                onChange={(e) => setTableSize(e.target.value as TableLabelSize)}
              >
                <option value="pequena">Pequena (altura 4,8 cm)</option>
                <option value="media">Média (altura 6,4 cm — padrão)</option>
                <option value="grande">Grande (altura 8,6 cm)</option>
                <option value="nome-inteiro">
                  Largura da página (Apenas com nome do aluno)
                </option>
              </select>
            </div>

            {tableSize === "nome-inteiro" && (
              <div className="field">
                <label htmlFor="label-name-height">
                  Altura da fonte entre (20 a 30 mm / 2 a 3 cm)
                </label>
                <div className={styles.heightRow}>
                  <input
                    id="label-name-height"
                    type="number"
                    min={minInputHeight}
                    max={maxInputHeight}
                    step={stepInputHeight}
                    value={tableNameOnlyHeightValue}
                    onChange={(e) =>
                      setTableNameOnlyHeightValue(Number(e.target.value))
                    }
                  />
                  <select
                    aria-label="Unidade de altura"
                    value={tableNameOnlyHeightUnit}
                    onChange={(e) =>
                      handleHeightUnitChange(e.target.value as HeightUnit)
                    }
                  >
                    <option value="cm">cm</option>
                    <option value="mm">mm</option>
                  </select>
                </div>
              </div>
            )}
          </>
        )}

        <div className="field">
          <label htmlFor="label-gap-mm">
            Distância entre etiquetas ({LABEL_GAP_PRESETS_MM.join(", ")} mm ·
            máx. {MAX_LABEL_GAP_MM} mm)
          </label>
          <input
            id="label-gap-mm"
            type="number"
            inputMode="decimal"
            min={MIN_LABEL_GAP_MM}
            max={MAX_LABEL_GAP_MM}
            step={0.1}
            value={labelGapInput}
            onChange={(e) => handleLabelGapInputChange(e.target.value)}
            onBlur={handleLabelGapBlur}
          />
        </div>

        {isZeroGap && (
          <div className={`field ${styles.checkboxField}`}>
            <label
              htmlFor="label-zero-gap-rounded"
              className={styles.checkboxLabel}
            >
              <input
                id="label-zero-gap-rounded"
                type="checkbox"
                checked={zeroGapRounded}
                onChange={(e) => setZeroGapRounded(e.target.checked)}
              />
              <span>Manter bordas arredondadas (border-radius)</span>
            </label>
          </div>
        )}

        <div className={styles.borderControlsGrid}>
          <div className="field">
            <label htmlFor="label-border-style">Tipo de borda</label>
            <select
              id="label-border-style"
              value={borderStyle}
              onChange={(e) =>
                handleBorderStyleChange(e.target.value as BorderStyleType)
              }
            >
              <option value="solid">Sólida</option>
              <option value="dashed">Tracejada</option>
              <option value="dotted">Pontilhada</option>
              <option value="double">Dupla</option>
              <option value="none">Sem borda</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="label-border-width">
              Tamanho da borda ({minBorderWidth}–{maxBorderWidth}px)
            </label>
            <input
              id="label-border-width"
              type="number"
              inputMode="numeric"
              min={minBorderWidth}
              max={maxBorderWidth}
              step={1}
              disabled={borderStyle === "none"}
              value={borderWidthInput}
              onChange={(e) => handleBorderWidthInputChange(e.target.value)}
              onBlur={handleBorderWidthBlur}
            />
          </div>
        </div>

        <div className={styles.colorGrid}>
          <div className={`field ${styles.colorField}`}>
            <label htmlFor="label-border-color">Cor da borda</label>
            <input
              id="label-border-color"
              type="color"
              disabled={borderStyle === "none"}
              value={borderColor}
              onChange={(e) => setBorderColor(e.target.value)}
            />
          </div>

          <div className={`field ${styles.colorField}`}>
            <label htmlFor="label-school-color">Cor da escola</label>
            <input
              id="label-school-color"
              type="color"
              disabled={metrics.nameOnly}
              value={schoolColor}
              onChange={(e) => setSchoolColor(e.target.value)}
            />
          </div>

          <div className={`field ${styles.colorField}`}>
            <label htmlFor="label-student-color">Cor do nome</label>
            <input
              id="label-student-color"
              type="color"
              value={studentNameColor}
              onChange={(e) => setStudentNameColor(e.target.value)}
            />
          </div>

          <div className={`field ${styles.colorField}`}>
            <label htmlFor="label-classroom-color">Cor da turma</label>
            <input
              id="label-classroom-color"
              type="color"
              disabled={metrics.nameOnly}
              value={classroomColor}
              onChange={(e) => setClassroomColor(e.target.value)}
            />
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleReset}>
          Restaurar padrão
        </button>
      </div>

      <div className="preview-area">
        {sheets.map((sheetStudents, sheetIdx) => (
          <A4Sheet key={sheetIdx} pageNumber={sheetIdx + 1}>
            <div className={`cut-grid ${styles.labelsGrid}`} style={gridStyle}>
              {sheetStudents.map((student, i) => (
                <div
                  key={i}
                  className={`cut-cell ${styles.labelCell} ${
                    metrics.nameOnly ? styles.nameOnlyCell : ""
                  }`}
                  style={cellStyle}
                >
                  {!metrics.nameOnly && (
                    <div className={styles.schoolCaption}>{schoolName}</div>
                  )}
                  <div className={styles.studentName}>{student}</div>
                  {!metrics.nameOnly && (
                    <div className={styles.classroomCaption}>{classroom}</div>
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
