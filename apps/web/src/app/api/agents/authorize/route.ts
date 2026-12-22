import { NextRequest, NextResponse } from "next/server";
import { agentsRegistry } from "@/lib/pilot";

const MEDICAL_AGENTS = new Set(["club_doctor", "head_of_sports_science", "physiotherapist"]);
const MEDICAL_TOOLS = new Set(["get_injury_history"]);
const LOAN_ALLOWED = new Set(["licensed_feed", "open_dataset", "club_camera", "host_club_loan_share"]);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ title: "INVALID_JSON", status: 400 }, { status: 400 });
  }
  const { agent_id, tool_name, org_id = "org_pilot_tactica_demo", payload = {} } = body as {
    agent_id: string;
    tool_name: string;
    org_id?: string;
    payload?: Record<string, unknown>;
  };

  const featureMedical = process.env.FEATURE_MEDICAL === "true";
  const mvpPaSearch = process.env.MVP_ENABLE_PA_WEB_SEARCH === "true";

  if ((MEDICAL_AGENTS.has(agent_id) || MEDICAL_TOOLS.has(tool_name)) && !featureMedical) {
    return NextResponse.json(
      {
        authorized: false,
        code: "FEATURE_MEDICAL_DISABLED",
        detail: `Fail-closed (403): '${agent_id}.${tool_name}' is locked while FEATURE_MEDICAL=false (GDPR Art. 9 DPIA + Responsible Clinician gate).`,
      },
      { status: 403 }
    );
  }

  if (agent_id === "performance_analyst" && tool_name === "web_search" && !mvpPaSearch) {
    return NextResponse.json(
      {
        authorized: false,
        code: "PA_WEB_SEARCH_DISABLED_MVP",
        detail: "performance_analyst.web_search is disabled in MVP (MVP_ENABLE_PA_WEB_SEARCH=false).",
      },
      { status: 403 }
    );
  }

  const role = agentsRegistry.agents.find((a) => a.id === agent_id);
  const tool = agentsRegistry.tools.find((t) => t.id === tool_name);
  if (!role || !tool || !role.tools.includes(tool_name) || !tool.allowed_agents.includes(agent_id)) {
    return NextResponse.json(
      {
        authorized: false,
        code: "DEFAULT_DENY_TOOL_BLOCKED",
        detail: `Default-deny violation: '${agent_id}' is not permitted to invoke '${tool_name}' under config/tools.yaml ∩ config/roles.yaml.`,
      },
      { status: 403 }
    );
  }

  if (
    ["scout", "chief_scout", "loan_manager"].includes(agent_id) &&
    ["find_similar_players", "get_player_profile", "get_transfer_value", "compare_players", "get_player_metrics"].includes(tool_name)
  ) {
    const age = typeof payload.age === "number" ? payload.age : null;
    if (age !== null && age < 16 && payload.guardian_consent_verified !== true) {
      return NextResponse.json(
        {
          authorized: false,
          code: "FIFA_ART19_MINOR_BLOCKED",
          detail: `FIFA RSTP Art. 19 protection: profiling U16 player (age=${age}) blocked without verified guardian consent.`,
        },
        { status: 403 }
      );
    }
  }

  if (agent_id === "loan_manager" && tool_name === "search_clips") {
    const src = String(payload.rights_source_type || "");
    const activeLink = Boolean(payload.active_loan_link);
    const clipOrg = String(payload.org_id || "");
    if (src === "youtube_demo") {
      return NextResponse.json(
        { authorized: false, code: "LOAN_CLIP_YOUTUBE_DENIED", detail: "loan_manager.search_clips strictly forbids youtube_demo assets." },
        { status: 403 }
      );
    }
    if (!LOAN_ALLOWED.has(src) || !activeLink || (clipOrg !== org_id && src !== "host_club_loan_share")) {
      return NextResponse.json(
        { authorized: false, code: "LOAN_CLIP_CROSS_TENANT_DENIED", detail: "Clip denied: requires active loan link and licensed/shared rights." },
        { status: 403 }
      );
    }
  }

  return NextResponse.json({
    authorized: true,
    code: "AUTHORIZED",
    agent_id,
    tool_name,
    org_id,
    tenant_isolation: tool.tenant_isolation,
  });
}
