"""TACTICA Red-Team Security, Compliance, Analytics & API Verification Suite."""
from __future__ import annotations

import json
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

from apps.api.tactica_api.main import app
from tactica_agents.tool_gateway import (
    MedicalFeatureDisabledError,
    MinorProtectionError,
    PolicyDeniedError,
    ToolGateway,
)
from tactica_agents.validators import validate_citations, validate_confidence_gate, validate_numeric_grounding
from tactica_analytics.engine import compute_match_metrics, compute_player_style_vector, compute_shot_xg
from tactica_ingest.ffmpeg_commands import build_full_match_sprite_command
from tactica_delivery.voice_cache import compute_voice_cache_key

ROOT = Path(__file__).resolve().parents[2]
PILOT_DIR = ROOT / "evals" / "pilot_match_pack"
client = TestClient(app)


def test_health_endpoint_and_v2_1_model_pins():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["feature_flags"]["FEATURE_MEDICAL"] is False
    assert data["feature_flags"]["MVP_ENABLE_PA_WEB_SEARCH"] is False
    assert data["agents_registered"] == 19
    assert data["model_pins"]["primary"] == "gemini-3.8-flash"
    assert data["model_pins"]["groq_fallback"] == "openai/gpt-oss-120b"


def test_feature_medical_false_fails_closed_403():
    gw = ToolGateway(ROOT / "config/roles.yaml", ROOT / "config/tools.yaml", feature_medical=False)
    for med_agent in ("club_doctor", "head_of_sports_science", "physiotherapist"):
        with pytest.raises(MedicalFeatureDisabledError):
            gw.authorize_tool_call(med_agent, "get_injury_history", "org_test")

    resp = client.post(
        "/v1/agents/authorize-tool",
        headers={"X-Tactica-Org-Id": "org_test"},
        json={"agent_id": "club_doctor", "tool_name": "get_injury_history"},
    )
    assert resp.status_code == 403
    assert resp.json()["title"] == "FEATURE_MEDICAL_DISABLED"


def test_performance_analyst_web_search_disabled_in_mvp():
    gw = ToolGateway(ROOT / "config/roles.yaml", ROOT / "config/tools.yaml", mvp_enable_pa_web_search=False)
    with pytest.raises(PolicyDeniedError) as exc:
        gw.authorize_tool_call("performance_analyst", "web_search", "org_test")
    assert exc.value.code == "PA_WEB_SEARCH_DISABLED_MVP"


def test_default_deny_blocks_unauthorized_tool_escalation():
    gw = ToolGateway(ROOT / "config/roles.yaml", ROOT / "config/tools.yaml")
    with pytest.raises(PolicyDeniedError) as exc:
        gw.authorize_tool_call("fitness_coach", "find_similar_players", "org_test")
    assert exc.value.code == "DEFAULT_DENY_TOOL_BLOCKED"


def test_fifa_art19_u16_minor_protection_gate():
    gw = ToolGateway(ROOT / "config/roles.yaml", ROOT / "config/tools.yaml")
    with pytest.raises(MinorProtectionError):
        gw.authorize_tool_call(
            "scout",
            "find_similar_players",
            "org_test",
            payload={"age": 15, "guardian_consent_verified": False},
        )
    ok = gw.authorize_tool_call(
        "scout",
        "find_similar_players",
        "org_test",
        payload={"age": 15, "guardian_consent_verified": True},
    )
    assert ok["authorized"] is True


def test_loan_manager_clip_scoping_matrix():
    gw = ToolGateway(ROOT / "config/roles.yaml", ROOT / "config/tools.yaml")
    clips = json.loads((PILOT_DIR / "clips_manifest.json").read_text())["loan_manager_policy_test_clips"]
    for clip in clips:
        if clip["expected_loan_manager_access"] == "allow":
            res = gw.authorize_tool_call("loan_manager", "search_clips", "org_pilot_tactica_demo", payload=clip)
            assert res["authorized"] is True
        else:
            with pytest.raises(PolicyDeniedError):
                gw.authorize_tool_call("loan_manager", "search_clips", "org_pilot_tactica_demo", payload=clip)


def test_rights_attestation_required_before_upload_presign():
    r0 = client.post("/v1/uploads/presign", json={"match_title": "Test", "filename": "m.mp4", "source_type": "club_camera", "attested": True})
    assert r0.status_code == 401

    r1 = client.post(
        "/v1/uploads/presign",
        headers={"X-Tactica-Org-Id": "org_club_a"},
        json={"match_title": "Test", "filename": "m.mp4", "source_type": "club_camera", "attested": False},
    )
    assert r1.status_code == 400

    r2 = client.post(
        "/v1/uploads/presign",
        headers={"X-Tactica-Org-Id": "org_club_a"},
        json={"match_title": "YT Demo", "filename": "demo.mp4", "source_type": "youtube_demo", "attested": True},
    )
    assert r2.status_code == 200
    assert r2.json()["rights_verdict"]["confidence_cap"] == 0.62
    assert r2.json()["rights_verdict"]["optical_tracking_allowed"] is False


def test_confidence_gate_and_citation_validators():
    events = json.loads((PILOT_DIR / "events_expected.json").read_text())["events"]
    events_by_id = {e["id"]: e for e in events}
    clips = json.loads((PILOT_DIR / "clips_manifest.json").read_text())["clips"]
    clip_ids = {c["id"] for c in clips}

    low_ev = next(e for e in events if e["confidence"] < 0.70 and e["review_status"] != "confirmed")
    med_ev = next(e for e in events if 0.70 <= e["confidence"] < 0.90 and e["review_status"] != "confirmed")

    res_low = validate_confidence_gate([{"claim": f"Key duel occurred [E:{low_ev['id']}]."}], events_by_id)
    assert res_low["passed"] is False

    res_med_bad = validate_confidence_gate([{"claim": f"Direct pass broke lines [E:{med_ev['id']}]."}], events_by_id)
    assert res_med_bad["passed"] is False

    res_med_ok = validate_confidence_gate(
        [{"claim": f"Medium-confidence pass (pending QA review) broke lines [E:{med_ev['id']}]."}],
        events_by_id,
    )
    assert res_med_ok["passed"] is True

    cit_bad = validate_citations([{"claim": "Home dominated midfield."}], set(events_by_id), clip_ids)
    assert cit_bad["passed"] is False

    num_bad = validate_numeric_grounding("Home produced 4.92 xG in the first half.", {"1.827", "1.981"})
    assert num_bad["passed"] is False


def test_ffmpeg_sprites_never_truncate_with_frames_v_1():
    cmd = build_full_match_sprite_command("match.mp4")
    assert "-frames:v" not in cmd
    assert "timeline_sprite_%02d.jpg" in cmd


def test_deterministic_analytics_and_voice_cache():
    events = json.loads((PILOT_DIR / "events_expected.json").read_text())["events"]
    res = compute_match_metrics(events, "tm_pilot_home", "tm_pilot_away")
    assert res["teams"]["tm_pilot_home"]["goals"] == 3
    assert res["teams"]["tm_pilot_away"]["goals"] == 2
    assert res["events_excluded_low_conf"] == 2
    assert compute_shot_xg(94.0, 34.0, is_penalty=True) == 0.76
    vec = compute_player_style_vector({"passes_completed": 55, "shots": 4, "goals": 1, "xg": 0.66})
    assert len(vec) == 64

    h1, k1 = compute_voice_cache_key("org_a", "v1", "eleven_v4_turbo", "Home pressed high.")
    h2, k2 = compute_voice_cache_key("org_a", "v1", "eleven_v4_turbo", "  Home   pressed  high. ")
    assert h1 == h2 and k1 == k2


def test_pilot_api_endpoints_and_sse_stream():
    r = client.get("/v1/pilot/summary")
    assert r.status_code == 200
    assert r.json()["match_metadata"]["match"]["home_score"] == 3

    r_tact = client.get("/v1/pilot/tactics")
    assert r_tact.status_code == 200
    assert len(r_tact.json()["home_pass_network"]["nodes"]) >= 10

    r_agents = client.post("/v1/agents/run-mvp")
    assert r_agents.status_code == 200
    assert len(r_agents.json()["agents"]) == 6

    r_stream = client.get("/v1/matches/mtc_pilot_metrica_g2/stream")
    assert r_stream.status_code == 200
    assert "ready" in r_stream.text
