export interface Decision {
  id: number;
  question: string;
  cue: string;
  chosen: string;
  rejected: string;
  falsifier: string;
  evidence: string;
  confirmations: number;
  reversals: number;
  missing: number;
  createdAt: string;
}
export type NewDecision = Pick<Decision, "question" | "cue" | "chosen" | "rejected" | "falsifier" | "evidence">;
export type Tally = "confirmations" | "reversals" | "missing";

const KEY = "tactica.notebook";
const local = (): Decision[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as Decision[]; } catch { return []; }
};

/** Uses the server notebook when a database is configured, otherwise this browser. */
export async function loadDecisions(): Promise<{ where: "server" | "browser"; items: Decision[] }> {
  try {
    const res = await fetch("/api/notebook", { cache: "no-store" });
    if (res.ok) return { where: "server", items: (await res.json()).items };
  } catch { /* fall back to the browser */ }
  return { where: "browser", items: local() };
}

export async function saveDecision(entry: NewDecision): Promise<"server" | "browser"> {
  try {
    const res = await fetch("/api/notebook", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) });
    if (res.ok) return "server";
  } catch { /* fall back to the browser */ }
  localStorage.setItem(KEY, JSON.stringify([{ ...entry, id: Date.now(), confirmations: 0, reversals: 0, missing: 0, createdAt: new Date().toISOString() }, ...local()].slice(0, 100)));
  return "browser";
}

export async function tallyDecision(where: "server" | "browser", id: number, field: Tally) {
  if (where === "server") {
    const res = await fetch("/api/notebook", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, field }) });
    if (!res.ok) throw new Error("Could not update");
    return;
  }
  localStorage.setItem(KEY, JSON.stringify(local().map((d) => (d.id === id ? { ...d, [field]: d[field] + 1 } : d))));
}
