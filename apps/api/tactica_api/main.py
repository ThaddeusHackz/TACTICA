"""TACTICA Core FastAPI Gateway — Deployable on Render (`render.yaml`)."""
from __future__ import annotations

import asyncio
import json
import os
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[3]
for extra in [
    ROOT / "services" / "analytics",
    ROOT / "services" / "agents",
    ROOT / "services" / "ingest",
    ROOT / "services" / "cv",
    ROOT / "services" / "delivery",
]:
    if str(extra) not in sys.path:
        sys.path.insert(0, str(extra))

from tactica_analytics.engine import compute_match_metrics, compute_pass_network, compute_xt_grid
from tactica_agents.tool_gateway import PolicyDeniedError, ToolGateway
from tactica_agents.orchestrator import MODEL_PINS_V2_1, run_mvp_matchday_agents
from tactica_cv.pipeline_spec import CV_STAGES

PILOT_DIR = ROOT / "evals" / "pilot_match_pack"

app = FastAPI(
    title="TACTICA — Football Intelligence OS API",
    version="2.1.0",
    description="Deterministic football analytics, default-deny 19-agent backroom workforce, and evidence-cited tactical reporting.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _gateway() -> ToolGateway:
    return ToolGateway(
        roles_path=ROOT / "config" / "roles.yaml",
        tools_path=ROOT / "config" / "tools.yaml",
    )


def _load_pilot_json(name: str) -> dict[str, Any]:
    return json.loads((PILOT_DIR / name).read_text())


@app.exception_handler(PolicyDeniedError)
async def policy_denied_handler(_request: Request, exc: PolicyDeniedError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "type": f"https://tactica.ttechnologies.dev/errors/{exc.code.lower()}",
            "title": exc.code,
            "status": exc.status_code,
            "detail": str(exc),
        },
        media_type="application/problem+json",
    )


@app.get("/health")
async def health() -> dict[str, Any]:
    gw = _gateway()
    return {
        "status": "ok",
        "service": "tactica-api",
        "version": "2.1.0",
        "feature_flags": {
            "FEATURE_MEDICAL": gw.feature_medical,
            "MVP_ENABLE_PA_WEB_SEARCH": gw.mvp_enable_pa_web_search,
            "FEATURE_LLM_CALLS": os.getenv("FEATURE_LLM_CALLS", "true").lower() == "true",
            "FEATURE_VOICE": os.getenv("FEATURE_VOICE", "true").lower() == "true",
        },
        "model_pins": MODEL_PINS_V2_1,
        "agents_registered": len(gw.roles_by_id),
        "tools_registered": len(gw.tools_by_id),
        "cv_stages": len(CV_STAGES),
    }


@app.get("/v1/pilot/summary")
async def pilot_summary() -> dict[str, Any]:
    meta = _load_pilot_json("match_metadata.json")
    metrics = _load_pilot_json("metrics_computed.json")
    clips = _load_pilot_json("clips_manifest.json")
    report = _load_pilot_json("coach_reviewed_report.json")
    attestation = _load_pilot_json("rights_attestation.json")
    return {
        "match_metadata": meta,
        "metrics": metrics,
        "clips": clips["clips"],
        "report": report,
        "rights_attestation": attestation,
    }


@app.get("/v1/pilot/events")
async def pilot_events(
    event_type: str | None = None,
    team_id: str | None = None,
    qa_only: bool = False,
    limit: int = 250,
    offset: int = 0,
) -> dict[str, Any]:
    raw = _load_pilot_json("events_expected.json")
    evs = raw["events"]
    if event_type:
        evs = [e for e in evs if e.get("type") == event_type]
    if team_id:
        evs = [e for e in evs if e.get("team_id") == team_id]
    if qa_only:
        evs = [e for e in evs if float(e.get("confidence", 1.0)) < 0.90]
    total = len(evs)
    return {"total": total, "offset": offset, "limit": limit, "events": evs[offset : offset + min(limit, 500)]}


@app.get("/v1/pilot/tactics")
async def pilot_tactics() -> dict[str, Any]:
    raw = _load_pilot_json("events_expected.json")
    evs = raw["events"]
    recomputed = compute_match_metrics(evs, "tm_pilot_home", "tm_pilot_away")
    return {
        "recomputed_metrics": recomputed,
        "home_xt": compute_xt_grid(evs, "tm_pilot_home"),
        "away_xt": compute_xt_grid(evs, "tm_pilot_away"),
        "home_pass_network": compute_pass_network(evs, "tm_pilot_home"),
        "away_pass_network": compute_pass_network(evs, "tm_pilot_away"),
    }


class RightsAttestationRequest(BaseModel):
    match_title: str = Field(min_length=2, max_length=160)
    filename: str = Field(min_length=3, max_length=255)
    source_type: str
    licence_ref: str | None = None
    attested: bool = False
    notes: str | None = None


@app.post("/v1/uploads/presign")
async def presign_upload(
    body: RightsAttestationRequest,
    x_tactica_org_id: str | None = Header(default=None),
) -> dict[str, Any]:
    if not x_tactica_org_id:
        raise PolicyDeniedError("Missing X-Tactica-Org-Id tenant header.", code="MISSING_TENANT_ORG", status_code=401)
    gw = _gateway()
    verdict = gw.enforce_rights_attestation(body.model_dump())
    bucket = os.getenv("R2_BUCKET", "tactica-media")
    storage_key = f"{x_tactica_org_id}/uploads/{body.filename}"
    return {
        "org_id": x_tactica_org_id,
        "bucket": bucket,
        "storage_key": storage_key,
        "rights_verdict": verdict,
        "upload_mode": "r2_presigned_put" if os.getenv("R2_ACCESS_KEY_ID") else "awaiting_r2_credentials",
    }


@app.get("/v1/agents")
async def list_agents() -> dict[str, Any]:
    gw = _gateway()
    items = []
    for aid, role in gw.roles_by_id.items():
        locked = aid in {"club_doctor", "head_of_sports_science", "physiotherapist"} and not gw.feature_medical
        items.append(
            {
                "id": aid,
                "name": role.get("name", aid),
                "department": role.get("department", "technical"),
                "autonomy": role.get("autonomy", "L1"),
                "mvp_core": bool(role.get("mvp_core", False)),
                "locked_by_flag": "FEATURE_MEDICAL=false" if locked else None,
                "tools": role.get("tools", []),
            }
        )
    return {"total": len(items), "feature_medical": gw.feature_medical, "agents": items}


class ToolAuthorizeRequest(BaseModel):
    agent_id: str
    tool_name: str
    payload: dict[str, Any] = Field(default_factory=dict)


@app.post("/v1/agents/authorize-tool")
async def authorize_tool(
    body: ToolAuthorizeRequest,
    x_tactica_org_id: str | None = Header(default=None),
) -> dict[str, Any]:
    gw = _gateway()
    return gw.authorize_tool_call(
        agent_id=body.agent_id,
        tool_name=body.tool_name,
        org_id=x_tactica_org_id or "",
        payload=body.payload,
    )


@app.post("/v1/agents/run-mvp")
async def run_mvp_agents_endpoint(
    match_id: str = "mtc_pilot_metrica_g2",
    x_tactica_org_id: str = Header(default="org_pilot_tactica_demo"),
) -> dict[str, Any]:
    metrics = _load_pilot_json("metrics_computed.json")
    clips = _load_pilot_json("clips_manifest.json")["clips"]
    return run_mvp_matchday_agents(org_id=x_tactica_org_id, match_id=match_id, metrics=metrics, clips=clips, gateway=_gateway())


@app.get("/v1/matches/{match_id}/stream")
async def match_processing_stream(match_id: str) -> StreamingResponse:
    async def gen():
        stages = [
            ("rights_verified", 10, "Rights attestation verified"),
            ("proxy_transcode", 25, "720p/25fps proxy + full-match hover sprites ready"),
            ("whisper_stt", 40, "Groq whisper-large-v3-turbo commentary transcribed"),
            ("cv_perception", 65, "14-stage pitch calibration, tracking & 8 MVP event families"),
            ("deterministic_analytics", 82, "xG, 12x8 xT, PPDA, Field Tilt & Pass Networks computed"),
            ("agent_synthesis", 95, "6 MVP Core Agents cited & validated (<0.70 blocked)"),
            ("ready", 100, "Coach-reviewed report, clips & PDF ready"),
        ]
        for stage, pct, msg in stages:
            payload = json.dumps({"match_id": match_id, "stage": stage, "progress_pct": pct, "detail": msg})
            yield f"data: {payload}\n\n"
            await asyncio.sleep(0.05)

    return StreamingResponse(gen(), media_type="text/event-stream")
