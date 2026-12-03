const PREFIX = "apoio-pedagogico:draft:v1:";

export function loadDraft<T extends object>(
  toolKey: string,
): Partial<T> | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(`${PREFIX}${toolKey}`);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }

    return parsed as Partial<T>;
  } catch {
    return null;
  }
}

export function saveDraft<T extends object>(toolKey: string, data: T): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(`${PREFIX}${toolKey}`, JSON.stringify(data));
  } catch {
    // Ignora erros de quota excedida ou bloqueio de armazenamento privado
  }
}

export function clearDraft(toolKey: string): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(`${PREFIX}${toolKey}`);
  } catch {
    // Ignora falhas de acesso ao storage
  }
}
