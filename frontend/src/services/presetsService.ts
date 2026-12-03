import type { ToolId } from "../types/ToolId";
import type { PresetItem } from "../types/PresetItem";
import API_BASE_URL from "./api";

export async function fetchPresets(): Promise<PresetItem[]> {
  const res = await fetch(`${API_BASE_URL}/api/presets`);
  if (!res.ok) throw new Error("Falha ao buscar modelos salvos.");
  const json = await res.json();
  return json.data ?? [];
}

export async function savePreset(
  title: string,
  tool: ToolId,
  payload: Record<string, unknown>,
): Promise<PresetItem> {
  const res = await fetch(`${API_BASE_URL}/api/presets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, tool, payload }),
  });
  if (!res.ok) throw new Error("Falha ao salvar modelo.");
  const json = await res.json();
  return json.data;
}
