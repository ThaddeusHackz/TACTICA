/**
 * Deterministic citation check: every [E:..], [C:..], [M:..] or [S:..] marker in a model reply
 * must point at something that was actually in the permitted evidence.
 */
export interface CitationReport {
  total: number;
  invalid: string[];
  status: "verified" | "unverified" | "none";
}

export function checkCitations(
  text: string,
  known: { events: ReadonlySet<string>; clips: ReadonlySet<string>; metrics: ReadonlySet<string>; urls: ReadonlySet<string> },
): CitationReport {
  const invalid: string[] = [];
  let total = 0;
  const sets = { E: known.events, C: known.clips, M: known.metrics, S: known.urls };
  for (const [marker, first, body] of text.matchAll(/\[\s*(E|C|M|S):\s*([^\]]+?)\s*\]/g)) {
    total += 1;
    if (first === "S") {
      if (!known.urls.has(body)) invalid.push(marker);
      continue;
    }
    // One marker may carry several ids, sometimes of different kinds: [C:clp_x @ 1:00; E:evt_y].
    const ok = body.split(/[,;]/).every((part) => {
      const ids = part.match(/\b(?:evt|clp)_[a-z]+_\d+\b/g);
      if (ids) return ids.every((id) => (id.startsWith("evt_") ? sets.E : sets.C).has(id));
      const [, kind = first, rest] = part.trim().match(/^(?:([ECM]):\s*)?(.*)$/)!;
      return sets[kind as "E" | "C" | "M"].has(rest.split(/\s+/)[0]);
    });
    if (!ok) invalid.push(marker);
  }
  return { total, invalid, status: total === 0 ? "none" : invalid.length ? "unverified" : "verified" };
}

/**
 * The pilot event record has no off-ball positions, so any claim about the spacing between players
 * is invented. Returns the offending phrase, if there is one.
 */
export function unsupportedSpacing(text: string): string | null {
  const unit = "(?:m|metres?|meters?|yards?)";
  const patterns = [
    new RegExp(`\\d+(?:\\.\\d+)?[\\s\\u00a0\\u202f-]*${unit}\\s+(?:away|apart|behind|between|off|from)\\b`, "i"),
    new RegExp(`\\b(?:defender|player|presser|cover|teammate|runner)s?\\s+(?:(?:was|is|were|are)\\s+)?within\\s*[~≈]?\\s*\\d+(?:\\.\\d+)?[\\s\\u00a0\\u202f-]*${unit}\\b`, "i"),
    new RegExp(`\\b(?:gap|distance) of\\s*[~≈]?\\s*\\d+(?:\\.\\d+)?[\\s\\u00a0\\u202f-]*${unit}\\b`, "i"),
  ];
  for (const p of patterns) {
    const hit = text.match(p);
    if (hit) return hit[0];
  }
  return null;
}
