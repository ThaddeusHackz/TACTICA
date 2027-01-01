import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(WEB_DIR, "..", "..");
const PILOT_DIR = path.join(REPO_ROOT, "evals", "pilot_match_pack");
const CONFIG_DIR = path.join(REPO_ROOT, "config");
const OUT_DIR = path.join(WEB_DIR, "src", "data");

fs.mkdirSync(OUT_DIR, { recursive: true });

const meta = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, "match_metadata.json"), "utf8"));
const metrics = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, "metrics_computed.json"), "utf8"));
const clipsRaw = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, "clips_manifest.json"), "utf8"));
const report = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, "coach_reviewed_report.json"), "utf8"));
const rightsAttestation = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, "rights_attestation.json"), "utf8"));
const eventsPayload = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, "events_expected.json"), "utf8"));
const allEvents = eventsPayload.events || [];

const shots = allEvents.filter((e) => e.type === "shot");
const qaEvents = allEvents.filter((e) => e.confidence < 0.9 || e.review_status === "needs_review");

const citedIds = new Set();
const repStr = JSON.stringify(report);
for (const m of repStr.matchAll(/\[E:([a-zA-Z0-9_]+)\]/g)) {
  citedIds.add(m[1]);
}
for (const c of clipsRaw.clips || []) {
  if (c.event_id) citedIds.add(c.event_id);
}

const keyTypes = new Set(["shot", "goal", "corner", "free_kick", "tackle", "keeper_save", "card"]);
const timelineMap = new Map();
for (const e of allEvents) {
  if (keyTypes.has(e.type) || citedIds.has(e.id) || e.confidence < 0.9) {
    timelineMap.set(e.id, e);
  }
}
const timelineEvents = Array.from(timelineMap.values()).sort(
  (a, b) => a.period - b.period || a.ts_ms - b.ts_ms
);

const passNetworks = {};
for (const tid of ["tm_pilot_home", "tm_pilot_away"]) {
  const posAcc = new Map();
  const edgeCounts = new Map();

  for (const e of allEvents) {
    if (e.team_id !== tid) continue;
    if (e.player_id && e.start_x != null && e.start_y != null) {
      const cur = posAcc.get(e.player_id) || { sx: 0, sy: 0, n: 0 };
      cur.sx += Number(e.start_x);
      cur.sy += Number(e.start_y);
      cur.n += 1;
      posAcc.set(e.player_id, cur);
    }
    if (e.type === "pass" && e.outcome === "complete" && e.player_id) {
      const rec = e.attributes?.recipient_player_id;
      if (rec && rec !== e.player_id) {
        const key = `${e.player_id}::${rec}`;
        edgeCounts.set(key, (edgeCounts.get(key) || 0) + 1);
      }
    }
  }

  const nodes = Array.from(posAcc.entries())
    .map(([player_id, v]) => ({
      player_id,
      avg_x: Number((v.sx / v.n).toFixed(2)),
      avg_y: Number((v.sy / v.n).toFixed(2)),
      touches: v.n,
    }))
    .sort((a, b) => b.touches - a.touches);

  const edges = Array.from(edgeCounts.entries())
    .map(([k, passes]) => {
      const [source, target] = k.split("::");
      return { source, target, passes };
    })
    .filter((e) => e.passes >= 2)
    .sort((a, b) => b.passes - a.passes)
    .slice(0, 45);

  passNetworks[tid] = { team_id: tid, nodes, edges };
}

const XT_BASE = [
  [0.006, 0.008, 0.010, 0.012, 0.015, 0.018, 0.022, 0.028, 0.038, 0.052, 0.072, 0.095],
  [0.007, 0.009, 0.011, 0.014, 0.017, 0.021, 0.027, 0.035, 0.049, 0.070, 0.108, 0.165],
  [0.008, 0.010, 0.012, 0.015, 0.019, 0.024, 0.032, 0.044, 0.064, 0.098, 0.165, 0.275],
  [0.009, 0.011, 0.013, 0.016, 0.021, 0.027, 0.037, 0.052, 0.078, 0.128, 0.235, 0.410],
  [0.009, 0.011, 0.013, 0.016, 0.021, 0.027, 0.037, 0.052, 0.078, 0.128, 0.235, 0.410],
  [0.008, 0.010, 0.012, 0.015, 0.019, 0.024, 0.032, 0.044, 0.064, 0.098, 0.165, 0.275],
  [0.007, 0.009, 0.011, 0.014, 0.017, 0.021, 0.027, 0.035, 0.049, 0.070, 0.108, 0.165],
  [0.006, 0.008, 0.010, 0.012, 0.015, 0.018, 0.022, 0.028, 0.038, 0.052, 0.072, 0.095],
];

function xtCell(x, y) {
  const c = Math.max(0, Math.min(11, Math.floor((x / 105) * 12)));
  const r = Math.max(0, Math.min(7, Math.floor((y / 68) * 8)));
  return [r, c];
}

const xtGrids = {};
for (const tid of ["tm_pilot_home", "tm_pilot_away"]) {
  const grid = Array.from({ length: 8 }, () => Array(12).fill(0));
  let totalXt = 0;
  for (const e of allEvents) {
    if (e.team_id !== tid) continue;
    if ((e.type === "pass" || e.type === "carry") && e.outcome === "complete") {
      if (e.start_x == null || e.start_y == null || e.end_x == null || e.end_y == null) continue;
      const sx = tid === "tm_pilot_home" ? e.start_x : 105 - e.start_x;
      const ex = tid === "tm_pilot_home" ? e.end_x : 105 - e.end_x;
      const [sr, sc] = xtCell(sx, e.start_y);
      const [er, ec] = xtCell(ex, e.end_y);
      const delta = XT_BASE[er][ec] - XT_BASE[sr][sc];
      if (delta > 0) {
        const [pr, pc] = xtCell(e.end_x, e.end_y);
        grid[pr][pc] = Number((grid[pr][pc] + delta).toFixed(4));
        totalXt += delta;
      }
    }
  }
  xtGrids[tid] = { total_xt: Number(totalXt.toFixed(4)), grid_12x8: grid };
}

fs.writeFileSync(
  path.join(OUT_DIR, "pilotBundle.json"),
  JSON.stringify({
    meta,
    metrics,
    clips: clipsRaw.clips || [],
    loanPolicyTestClips: clipsRaw.loan_manager_policy_test_clips || [],
    report,
    rightsAttestation,
    totalEventCount: allEvents.length,
    shots,
    qaEvents,
    timelineEvents,
    passNetworks,
    xtGrids,
  })
);

/** Fold YAML block scalars ("key: >" plus indented lines) onto one line before parsing. */
function foldBlockScalars(text) {
  return text.replace(
    /^( +)([A-Za-z0-9_]+):[ \t]*[>|][-+]?[ \t]*\n((?:\1[ \t]+\S.*\n)+)/gm,
    (_, indent, key, body) => `${indent}${key}: ${body.split("\n").map((l) => l.trim()).filter(Boolean).join(" ")}\n`,
  );
}

function parseSimpleYamlList(filePath, sectionKey) {
  const lines = foldBlockScalars(fs.readFileSync(filePath, "utf8")).split(/\r?\n/);
  const items = [];
  let inSection = false;
  let current = null;
  let currentArrayKey = null;

  const cleanVal = (raw) => {
    const v = raw.split(" #")[0].trim().replace(/^["']|["']$/g, "");
    if (v === "true") return true;
    if (v === "false") return false;
    return v;
  };

  for (const line of lines) {
    if (!inSection) {
      if (line.trim() === `${sectionKey}:`) inSection = true;
      continue;
    }
    if (/^[a-zA-Z0-9_]+:/.test(line) && !line.startsWith(" ")) break;
    const itemMatch = /^  - id:\s*(.+)$/.exec(line);
    if (itemMatch) {
      if (current) items.push(current);
      current = { id: cleanVal(itemMatch[1]) };
      currentArrayKey = null;
      continue;
    }
    if (!current) continue;
    const arrItem = /^      -\s+(.+)$/.exec(line);
    if (arrItem && currentArrayKey) {
      current[currentArrayKey].push(cleanVal(arrItem[1]));
      continue;
    }
    const kv = /^    ([a-zA-Z0-9_]+):\s*(.*)$/.exec(line);
    if (kv) {
      const k = kv[1];
      const rest = kv[2].trim();
      if (rest === "" || rest === "[]") {
        current[k] = [];
        currentArrayKey = rest === "" ? k : null;
      } else if (rest.startsWith("[") && rest.endsWith("]")) {
        const inner = rest.slice(1, -1).trim();
        current[k] = inner ? inner.split(",").map((s) => cleanVal(s)) : [];
        currentArrayKey = null;
      } else {
        current[k] = cleanVal(rest);
        currentArrayKey = null;
      }
    }
  }
  if (current) items.push(current);
  return items;
}

function parseSimpleYamlMap(filePath, sectionKey) {
  const lines = foldBlockScalars(fs.readFileSync(filePath, "utf8")).split(/\r?\n/);
  const items = [];
  let inSection = false;
  let current = null;
  let currentArrayKey = null;

  const cleanVal = (raw) => {
    const v = raw.split(" #")[0].trim().replace(/^["']|["']$/g, "");
    if (v === "true") return true;
    if (v === "false") return false;
    return v;
  };

  for (const line of lines) {
    if (!inSection) {
      if (line.trim() === `${sectionKey}:`) inSection = true;
      continue;
    }
    if (/^[a-zA-Z0-9_]+:/.test(line) && !line.startsWith(" ")) break;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const mapKey = /^  ([a-zA-Z0-9_]+):\s*$/.exec(line);
    if (mapKey) {
      if (current) items.push(current);
      current = { id: mapKey[1] };
      currentArrayKey = null;
      continue;
    }
    if (!current) continue;
    const arrItem = /^      -\s+(.+)$/.exec(line);
    if (arrItem && currentArrayKey) {
      current[currentArrayKey].push(cleanVal(arrItem[1]));
      continue;
    }
    const kv = /^    ([a-zA-Z0-9_]+):\s*(.*)$/.exec(line);
    if (kv) {
      const k = kv[1];
      const rest = kv[2].trim();
      if (rest === "" || rest === "[]") {
        current[k] = [];
        currentArrayKey = rest === "" ? k : null;
      } else if (rest.startsWith("[") && rest.endsWith("]")) {
        const inner = rest.slice(1, -1).trim();
        current[k] = inner ? inner.split(",").map((x) => cleanVal(x)) : [];
        currentArrayKey = null;
      } else {
        current[k] = cleanVal(rest);
        currentArrayKey = null;
      }
    }
  }
  if (current) items.push(current);
  return items;
}

const rawRoles = parseSimpleYamlList(path.join(CONFIG_DIR, "roles.yaml"), "agents");
const rawTools = parseSimpleYamlMap(path.join(CONFIG_DIR, "tools.yaml"), "tools");

const agents = rawRoles.map((r) => ({
  id: String(r.id),
  name: String(r.name || r.id),
  department: String(r.department || "Technical"),
  mission: String(r.mission || r.charter || ""),
  autonomy: String(r.autonomy || "L1"),
  approver: String(r.approver || "head_coach"),
  mvp_core: Boolean(r.mvp_core),
  medical_gated: Boolean(
    r.medical_gated ||
      r.feature_flag === "FEATURE_MEDICAL" ||
      ["club_doctor", "head_of_sports_science", "physiotherapist"].includes(String(r.id))
  ),
  model: String(r.model || r.primary_model || "gemini-3.8-flash"),
  tools: Array.isArray(r.tools) ? r.tools : [],
  outputs: Array.isArray(r.outputs) ? r.outputs : [],
  guardrails: Array.isArray(r.guardrails) ? r.guardrails : [],
}));

const tools = rawTools.map((t) => ({
  id: String(t.id),
  tier: String(t.tier || "read"),
  min_autonomy: String(t.min_autonomy || "L0"),
  feature_flags: Array.isArray(t.feature_flags) ? t.feature_flags : [],
  allowed_agents: Array.isArray(t.allowed_agents) ? t.allowed_agents : [],
  tenant_isolation: String(t.tenant_isolation || "org_id_rls"),
  description: String(t.description || ""),
}));

fs.writeFileSync(path.join(OUT_DIR, "agentsRegistry.json"), JSON.stringify({ agents, tools }));
// Compact rows for the deterministic player cards and Numbers Desk.
const rows = allEvents.map((e) => ({
  id: e.id, period: e.period, ms: e.video_ms, team: e.team_id, player: e.player_id,
  type: e.type, outcome: e.outcome, x: e.start_x, endX: e.end_x,
  to: e.attributes?.recipient_player_id ?? null, xg: e.attributes?.xg ?? null, review: e.review_status, confidence: e.confidence,
}));
const clipRanges = (clipsRaw.clips || []).map((c) => ({ id: c.id, start: c.start_ms, end: c.end_ms }));
fs.writeFileSync(path.join(OUT_DIR, "matchEvents.json"), JSON.stringify({ events: rows, clips: clipRanges }));

console.log(`[sync-pilot-data] Synced ${agents.length} agents, ${tools.length} tools, ${allEvents.length} events.`);
