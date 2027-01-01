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
    new RegExp(`[~≈]?\\s*\\d+(?:\\.\\d+)?[\\s\\u00a0\\u202f-]*${unit}\\s+of\\s+(?:free\\s+|open\\s+)?space\\b`, "i"),
  ];
  for (const p of patterns) {
    const hit = text.match(p);
    if (hit) return hit[0];
  }
  return null;
}

/**
 * Statements about what unseen players did or failed to do. A sentence that says the record cannot
 * show it, or asks for it to be checked, is allowed.
 */
export function unsupportedOffBall(text: string): string | null {
  const claim = /\b(?:did(?:\s+not|n['\u2019]t)\s+have|lacked|(?:a\s+|the\s+)?lack\s+of|failed\s+to\s+(?:close|block|cover|track)|there\s+was\s+no|left\s+(?:unmarked|unsupported|free))\b[^.!?\n]{0,80}?\b(?:passing\s+lanes?|second[\s\u2011-]*(?:line|presser|defender)|cover(?:ing)?|midfield(?:er)?|marker|runner)\b/i;
  const unseen = [
    claim,
    /\b(?:second[\s\u2010\u2011-]*line|cover(?:ing)?|supporting)[\s-]*(?:defender|presser|player|midfielder)s?\b[^.!?\n]{0,30}?\b(?:failed|did\s+not|didn['\u2019]t|was\s+(?:too\s+)?(?:slow|late)|arrived\s+late)\b/i,
    /\bleaving\s+(?:a\s+|an\s+)?(?:pocket\s+of\s+space|pocket|gap|space)\b[^.!?\n]{0,60}?\bexploit/i,
  ];
  const hedge = /\b(?:cannot|can['\u2019]t|not\s+(?:in|recorded|shown|known)|whether|if\s|needs?\s+video|check|verify|unknown)/i;
  for (const sentence of text.split(/(?<=[.!?])\s+|\n+/)) {
    if (hedge.test(sentence)) continue;
    for (const pattern of unseen) {
      const hit = sentence.match(pattern);
      if (hit) return hit[0];
    }
  }
  return null;
}
