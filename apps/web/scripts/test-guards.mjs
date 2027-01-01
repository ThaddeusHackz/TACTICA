// Deterministic checks for the answer guards and file signatures. Run with: node --experimental-strip-types
import assert from "node:assert/strict";
import { checkCitations, unsupportedOffBall, unsupportedSpacing } from "../src/lib/citations.ts";
import { identify } from "../src/lib/file-signature.ts";

const known = { events: new Set(["evt_pilot_0824"]), clips: new Set(["clp_pilot_002"]), metrics: new Set(["ppda"]), urls: new Set() };
assert.equal(checkCitations("[E:evt_pilot_0824] [ C:clp_pilot_002 @ 35:22] [M:ppda]", known).status, "verified");
assert.equal(checkCitations("[E:evt_pilot_9999]", known).status, "unverified");
assert.equal(checkCitations("[ C:clp_made_up @ 1:00]", known).status, "unverified");
assert.equal(checkCitations("no markers", known).status, "none");
assert.equal(checkCitations("[ C:clp_pilot_002 @ 35:07 ; E:evt_pilot_0824 ]", known).status, "verified");
assert.equal(checkCitations("[C:clp_pilot_002; E:evt_pilot_1]", known).status, "unverified");
assert.ok(unsupportedSpacing("the second defender was ~12 m away"));
assert.ok(unsupportedSpacing("an immediate cover defender within ~6\u202fm"));
assert.equal(unsupportedSpacing("win it back within 30 m of goal"), null);
assert.equal(unsupportedSpacing("6v4 in a 40 x 35 m area, then 5 passes"), null);
// Both sentences are from a real production answer.
assert.ok(unsupportedSpacing("This concedes ~5 m of space behind the front line"));
assert.ok(unsupportedOffBall("Because the home unit pressed high but did not have a midfield body to block the short passing lane, the ball was recovered."));
assert.ok(unsupportedOffBall("The lack of a \u201csecond line\u201d press meant the press collapsed."));
assert.equal(unsupportedOffBall("The record cannot show whether there was no cover behind the presser."), null);
assert.equal(unsupportedOffBall("Check the video: did the midfield close the passing lane?"), null);
assert.equal(unsupportedOffBall("Drill the second presser to close the passing lane."), null);
assert.ok(unsupportedOffBall("The second\u2011line defender failed to collapse quickly, leaving a pocket of space that the opposition exploited."));
assert.ok(unsupportedOffBall("The press broke, leaving space that the away side exploited."));
assert.equal(unsupportedOffBall("This would be disproved if the covering defender was late."), null);
const bytes = (s) => new TextEncoder().encode(s);
assert.ok("error" in identify("fake.mp4", bytes("not a video")));
assert.equal(identify("a.mp4", bytes("\0\0\0\x18ftypisom")).kind, "video");
assert.equal(identify("a.csv", bytes("a,b\n1,2\n")).kind, "records");
assert.ok("error" in identify("a.png", bytes("%PDF-1.7")));
console.log("Guards pass.");
