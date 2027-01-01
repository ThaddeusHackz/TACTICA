import { PILOT_WINDOWS, type PilotWindow, type WindowEvent } from "./pilot-windows";

export { PILOT_WINDOWS, type PilotWindow, type WindowEvent };
export type WindowKey = "A" | "B";

export function mediaClock(ms: number): string {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function playerLabel(id: string): string {
  const [, side, num] = id.split("_");
  return `${side === "home" ? "Home" : "Away"} Player${Number(num)}`;
}

export function describe(e: WindowEvent): string {
  const verb = e.type === "interception" ? "recovers" : e.type === "shot" ? `shoots (${e.outcome})` : `${e.outcome} pass`;
  return `${playerLabel(e.player)}: ${verb}`;
}
