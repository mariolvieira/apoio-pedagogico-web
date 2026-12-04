import { useEffect, useRef, useState } from "react";
import type { ToolId } from "../../types/ToolId";
import styles from "./styles.module.css";
import logo from "../../../public/logo.svg";

interface HeaderProps {
  activeTool: ToolId;
  onSelectTool: (toolId: ToolId) => void;
}

const TOOLS: { id: ToolId; shortLabel: string; label: string }[] = [
  { id: "flashcards", shortLabel: "Cartões", label: "Cartões Visuais" },
  { id: "reading-cards", shortLabel: "Leitura", label: "Fichas de Leitura" },
  {
    id: "activity-sheet",
    shortLabel: "Cabeçalho",
    label: "Cabeçalho e Folha",
  },
  {
    id: "labels-badges",
    shortLabel: "Etiquetas",
    label: "Etiquetas e Crachás",
  },
  { id: "bingo", shortLabel: "Bingo", label: "Bingo Educativo" },
  { id: "image-grid", shortLabel: "Cópias", label: "Grade de Cópias" },
  { id: "poster-maker", shortLabel: "Pôster", label: "Pôster Multi-A4" },
];

export function Header({ activeTool, onSelectTool }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState<boolean>(false);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const printMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPrintMenuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        printMenuRef.current &&
        !printMenuRef.current.contains(event.target as Node)
      ) {
        setIsPrintMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsPrintMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPrintMenuOpen]);

  useEffect(() => {
    function handleAfterPrint() {
      setIsPrinting(false);
    }

    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, []);

  function handleSelectTool(toolId: ToolId) {
    onSelectTool(toolId);
    setIsMenuOpen(false);
  }

  async function waitForPrintReady() {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      });
    });

    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready.then(() => undefined),
        new Promise<void>((resolve) => setTimeout(resolve, 400)),
      ]);
    }
  }

  async function handlePrintAction() {
    if (isPrinting) return;

    setIsPrintMenuOpen(false);
    setPrintError(null);
    setIsPrinting(true);

    try {
      if (typeof window === "undefined" || typeof window.print !== "function") {
        throw new Error("A impressão não é suportada neste navegador.");
      }

      await waitForPrintReady();
      window.print();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível iniciar a impressão. Tente novamente.";
      setPrintError(message);
    } finally {
      setIsPrinting(false);
    }
  }

  return (
    <header className={styles.toolbarTop}>
      <div className={styles.brandBar}>
        <div className={styles.brandBlock}>
          <span className={styles.brandBadge}>
            <img
              src={logo}
              alt="Apoio Pedagógico Web"
              className={styles.brandLogo}
            />
          </span>
        </div>

        <div className={styles.actionsGroup}>
          <div className={styles.printMenuWrapper} ref={printMenuRef}>
            <button
              type="button"
              disabled={isPrinting}
              aria-busy={isPrinting}
              className={`btn btn-primary ${styles.printIconBtn}`}
              aria-label={
                isPrinting
                  ? "Imprimindo documento"
                  : "Opções de impressão e PDF"
              }
              aria-expanded={isPrintMenuOpen}
              aria-haspopup="menu"
              onClick={() => {
                if (isPrinting) return;
                setPrintError(null);
                setIsPrintMenuOpen((prev) => !prev);
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              {isPrinting && <span>Imprimindo...</span>}
            </button>

            {isPrintMenuOpen && !isPrinting && (
              <div className={styles.printMenu} role="menu">
                <button
                  type="button"
                  role="menuitem"
                  disabled={isPrinting}
                  className={styles.printMenuItem}
                  onClick={handlePrintAction}
                >
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isPrinting}
                  className={styles.printMenuItem}
                  onClick={handlePrintAction}
                >
                  <span>Salvar em PDF</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className={styles.hamburgerBtn}
            aria-label={
              isMenuOpen
                ? "Fechar menu de ferramentas"
                : "Abrir menu de ferramentas"
            }
            aria-expanded={isMenuOpen}
            aria-controls="main-nav-tabs"
            onClick={() => setIsMenuOpen((prev) => !prev)}
          >
            <span
              className={`${styles.hamburgerLines} ${
                isMenuOpen ? styles.isOpen : ""
              }`}
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      {(isPrinting || printError) && (
        <div
          role={printError ? "alert" : "status"}
          aria-live={printError ? "assertive" : "polite"}
          className={`${styles.printStatusBanner} ${
            printError ? styles.isError : styles.isPrinting
          }`}
        >
          {printError ?? "Imprimindo... preparando folhas A4."}
        </div>
      )}

      <nav
        id="main-nav-tabs"
        className={`${styles.navTabs} ${isMenuOpen ? styles.isOpen : ""}`}
        aria-label="Ferramentas pedagógicas"
      >
        {TOOLS.map((tool) => {
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              title={tool.label}
              aria-current={isActive ? "page" : undefined}
              className={`${styles.navTabBtn} ${
                isActive ? styles.isActive : ""
              }`}
              onClick={() => handleSelectTool(tool.id)}
            >
              <span className={styles.labelFull}>{tool.label}</span>
              <span className={styles.labelCompact}>{tool.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
