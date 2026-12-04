import { useEffect, useState } from "react";
import { Header } from "./components/Header";
import { FlashcardsTool } from "./components/FlashcardsTool";
import { ReadingCardsTool } from "./components/ReadingCardsTool";
import { LabelsBadgesTool } from "./components/LabelsBadgesTool";
import { ActivityHeaderTool } from "./components/ActivityHeaderTool";
import { BingoGeneratorTool } from "./components/BingoGeneratorTool";
import { PosterMakerTool } from "./components/PosterMakerTool";
import { ImageGridRepeaterTool } from "./components/ImageGridRepeaterTool";
import type { ToolId } from "./types/ToolId";

const ACTIVE_TOOL_STORAGE_KEY = "apoio-pedagogico:active-tool:v1";

const VALID_TOOLS: ToolId[] = [
  "flashcards",
  "reading-cards",
  "labels-badges",
  "activity-sheet",
  "bingo",
  "image-grid",
  "poster-maker",
];

function getInitialActiveTool(): ToolId {
  if (typeof window === "undefined") return "flashcards";

  try {
    const saved = window.localStorage.getItem(ACTIVE_TOOL_STORAGE_KEY);
    if (saved && VALID_TOOLS.includes(saved as ToolId)) {
      return saved as ToolId;
    }
  } catch {
    // Ignora falhas de acesso ao localStorage
  }

  return "flashcards";
}

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>(getInitialActiveTool);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACTIVE_TOOL_STORAGE_KEY, activeTool);
    } catch {
      // Ignora erros de quota ou modo privado
    }
  }, [activeTool]);

  return (
    <div className="app-shell">
      <Header activeTool={activeTool} onSelectTool={setActiveTool} />

      {activeTool === "flashcards" && <FlashcardsTool />}
      {activeTool === "reading-cards" && <ReadingCardsTool />}
      {activeTool === "labels-badges" && <LabelsBadgesTool />}
      {activeTool === "activity-sheet" && <ActivityHeaderTool />}
      {activeTool === "bingo" && <BingoGeneratorTool />}
      {activeTool === "poster-maker" && <PosterMakerTool />}
      {activeTool === "image-grid" && <ImageGridRepeaterTool />}
    </div>
  );
}
