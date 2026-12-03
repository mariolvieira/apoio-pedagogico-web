import type { ToolId } from "./ToolId";

export interface PresetItem {
  id: string;
  title: string;
  tool: ToolId;
  createdAt: string;
  payload: Record<string, unknown>;
}
