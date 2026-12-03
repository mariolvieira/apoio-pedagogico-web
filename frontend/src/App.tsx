import { useState } from "react";
import { Header } from "./components/Header";
import { FlashcardsTool } from "./components/FlashcardsTool";
import { ReadingCardsTool } from "./components/ReadingCardsTool";
import { LabelsBadgesTool } from "./components/LabelsBadgesTool";
import { ActivityHeaderTool } from "./components/ActivityHeaderTool";
import { BingoGeneratorTool } from "./components/BingoGeneratorTool";
import { PosterMakerTool } from "./components/PosterMakerTool";
import { ImageGridRepeaterTool } from "./components/ImageGridRepeaterTool";
import type { ToolId } from "./types/ToolId";

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>("flashcards");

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
