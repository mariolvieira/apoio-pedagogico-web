import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "./styles.module.css";

interface A4SheetProps {
  children: React.ReactNode;
  pageNumber?: number;
  className?: string;
}

const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.15;

// Dimensões físicas da A4 em px aproximados (96dpi: 210mm = 793.7px, 297mm = 1122.52px)
const A4_WIDTH_PX = 793.7;
const A4_HEIGHT_PX = 1122.52;

function clampZoom(value: number): number {
  return Number(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)).toFixed(2));
}

function computeFitZoom(viewportWidth: number): number {
  if (typeof window === "undefined") return 1;
  const w = window.innerWidth;

  // Em telas de ~320px (< 370px), aplica exatamente 35% (0.35)
  if (w < 370) {
    return MIN_ZOOM;
  }

  // Em 768px (tablet retrato), usa quase toda a largura disponível do viewport
  if (w <= 768) {
    const usableWidth = Math.max(240, viewportWidth - 8);
    const fitRatio = usableWidth / A4_WIDTH_PX;
    return clampZoom(Math.min(1, Math.max(MIN_ZOOM, fitRatio)));
  }

  if (w <= 1024) {
    const usableWidth = Math.max(300, viewportWidth - 16);
    const fitRatio = usableWidth / A4_WIDTH_PX;
    return clampZoom(Math.min(0.95, Math.max(0.55, fitRatio)));
  }

  return 1;
}

// Estado compartilhado entre todas as instâncias de A4Sheet na tela
type ZoomListener = (nextZoom: number | null) => void;
let sharedUserZoom: number | null = null;
const zoomListeners = new Set<ZoomListener>();

function setSharedUserZoom(
  updater: number | null | ((prev: number | null) => number | null),
) {
  const nextValue =
    typeof updater === "function" ? updater(sharedUserZoom) : updater;
  if (nextValue === sharedUserZoom) return;
  sharedUserZoom = nextValue;
  zoomListeners.forEach((listener) => listener(sharedUserZoom));
}

export const A4Sheet: React.FC<A4SheetProps> = ({
  children,
  pageNumber,
  className = "",
}) => {
  const [userZoom, setUserZoom] = useState<number | null>(() => sharedUserZoom);
  const [autoZoom, setAutoZoom] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    const w = window.innerWidth;
    if (w < 370) return MIN_ZOOM;
    if (w < 600) return 0.46;
    if (w <= 768) return clampZoom((768 - 28) / A4_WIDTH_PX);
    if (w <= 1024) return 0.76;
    return 1;
  });

  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activeZoom = userZoom ?? autoZoom;
  const showToolbar = pageNumber === undefined || pageNumber === 1;

  // Inscreve esta folha nas mudanças globais de zoom
  useEffect(() => {
    const handleSync: ZoomListener = (nextZoom) => {
      setUserZoom(nextZoom);
    };
    zoomListeners.add(handleSync);
    setUserZoom(sharedUserZoom);

    return () => {
      zoomListeners.delete(handleSync);
    };
  }, []);

  const updateAutoZoom = useCallback(() => {
    const el = stageRef.current;
    const width = el ? el.clientWidth : window.innerWidth;
    setAutoZoom(computeFitZoom(width));
  }, []);

  useEffect(() => {
    updateAutoZoom();
    window.addEventListener("resize", updateAutoZoom);

    const el = stageRef.current;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        updateAutoZoom();
      });
      observer.observe(el);
    }

    return () => {
      window.removeEventListener("resize", updateAutoZoom);
      if (observer) observer.disconnect();
    };
  }, [updateAutoZoom]);

  // Suporte a Ctrl + Scroll do mouse sobre qualquer folha
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setSharedUserZoom((prev) => clampZoom((prev ?? autoZoom) + delta));
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [autoZoom]);

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = activeZoom;
    }
  }

  function handleTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    if (e.touches.length === 2 && pinchStartDistRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const currentDist = Math.hypot(dx, dy);
      const ratio = currentDist / pinchStartDistRef.current;
      setSharedUserZoom(clampZoom(pinchStartZoomRef.current * ratio));
    }
  }

  function handleTouchEnd() {
    pinchStartDistRef.current = null;
  }

  function handleZoomIn() {
    setSharedUserZoom(clampZoom(activeZoom + ZOOM_STEP));
  }

  function handleZoomOut() {
    setSharedUserZoom(clampZoom(activeZoom - ZOOM_STEP));
  }

  function handleResetZoom() {
    setSharedUserZoom(null);
    updateAutoZoom();
  }

  const mappedClass =
    className === "poster-sheet"
      ? `poster-sheet ${styles.posterSheet}`
      : className;

  const scaledWidth = Math.round(A4_WIDTH_PX * activeZoom);
  const scaledHeight = Math.round(A4_HEIGHT_PX * activeZoom);

  return (
    <div className={styles.sheetContainer}>
      {showToolbar && (
        <div
          className={styles.zoomToolbar}
          aria-label="Controles de zoom da folha"
        >
          <button
            type="button"
            className={styles.zoomBtn}
            onClick={handleZoomOut}
            disabled={activeZoom <= MIN_ZOOM}
            title="Diminuir zoom"
            aria-label="Diminuir zoom"
          >
            −
          </button>

          <span className={styles.zoomValue}>
            {Math.round(activeZoom * 100)}%
          </span>

          <button
            type="button"
            className={styles.zoomBtn}
            onClick={handleZoomIn}
            disabled={activeZoom >= MAX_ZOOM}
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
          >
            +
          </button>

          {userZoom !== null && (
            <button
              type="button"
              className={styles.zoomResetBtn}
              onClick={handleResetZoom}
              title="Ajustar à tela"
            >
              Ajustar
            </button>
          )}
        </div>
      )}

      <div
        ref={stageRef}
        className={styles.zoomViewport}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className={styles.zoomSizer}
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
          }}
        >
          <section
            className={`a4-sheet ${styles.zoomableSheet} ${mappedClass}`.trim()}
            style={
              {
                "--user-sheet-zoom": String(activeZoom),
              } as React.CSSProperties
            }
          >
            {children}
            {typeof pageNumber === "number" && (
              <footer className="sheet-footer">Página {pageNumber}</footer>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
