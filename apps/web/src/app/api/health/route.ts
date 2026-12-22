import { NextResponse } from "next/server";
import { agentsRegistry, pilotBundle } from "@/lib/pilot";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "tactica-web-os",
    runtime: "vercel-nextjs-15",
    version: "2.1.0",
    api_backend_configured: Boolean(process.env.API_BASE_URL),
    supabase_configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    feature_flags: {
      FEATURE_MEDICAL: process.env.FEATURE_MEDICAL === "true",
      MVP_ENABLE_PA_WEB_SEARCH: process.env.MVP_ENABLE_PA_WEB_SEARCH === "true",
    },
    counts: {
      agents: agentsRegistry.agents.length,
      tools: agentsRegistry.tools.length,
      pilot_events: pilotBundle.totalEventCount,
      pilot_clips: pilotBundle.clips.length,
    },
  });
}
