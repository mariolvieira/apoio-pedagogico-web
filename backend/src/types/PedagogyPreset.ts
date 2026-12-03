import type { ToolId } from "./ToolId.js";

export interface PedagogyPreset {
  id: string;
  title: string;
  tool: ToolId;
  createdAt: string;
  payload: Record<string, unknown>;
}
