export interface AskContext {
  match: string;
  period: number;
  clock: string;
  room: string;
  eventId: string;
}

let current: AskContext | null = null;

export function setAskContext(next: AskContext | null) {
  current = next;
  if (typeof window !== "undefined") window.dispatchEvent(new Event("tactica:context"));
}

export function getAskContext() {
  return current;
}

export function openAsk(question?: string) {
  window.dispatchEvent(new CustomEvent("tactica:ask", { detail: question }));
}
