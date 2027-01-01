// The Numbers Desk must agree with the reviewed pilot metrics. Run after sync-pilot-data.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filterRows, playerCard, status, teamNumbers } from "../src/lib/match-stats.ts";

const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const { events, clips } = json("../src/data/matchEvents.json");
const expected = json("../../../evals/pilot_match_pack/metrics_computed.json").teams;

for (const team of Object.keys(expected)) {
  const got = teamNumbers(events, team);
  assert.equal(got.goals, expected[team].goals);
  assert.equal(got.shots.length, expected[team].shots);
  assert.ok(Math.abs(got.xg - expected[team].xg) < 0.005, `${team} xG ${got.xg}`);
  // The stored pack counts every pass. The desk withholds those below 0.70 and unconfirmed.
  const held = events.filter((e) => e.team === team && e.confidence < 0.7 && e.review !== "confirmed" && e.type === "pass");
  assert.equal(got.completed, expected[team].passes_completed - held.filter((e) => e.outcome === "complete").length);
  assert.equal(got.passes, expected[team].passes_attempted - held.length);
}
const byState = ["leading", "level", "trailing"].map((state) => filterRows(events, { state, team: "tm_pilot_home" }).length);
assert.equal(byState.reduce((a, b) => a + b), events.length);
assert.equal(status(1, 1, 5, 10), "Observed once");
assert.equal(status(0, 0, 5, 10), "Not observed");
assert.equal(status(3, 4, 5, 10), "Small sample");
assert.equal(status(18, 20, 50, 100), "Candidate strength");
for (const claim of playerCard(events, clips, "pl_away_24").claims) {
  assert.ok(claim.won <= claim.total);
  if (claim.support) assert.ok(events.includes(claim.support));
}
console.log("Match stats agree with the reviewed pilot metrics.");
