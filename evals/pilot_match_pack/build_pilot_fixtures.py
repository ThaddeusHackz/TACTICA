#!/usr/bin/env python3
"""Build deterministic TACTICA Pilot Match Pack fixtures from Metrica Sports Sample_Game_2.

Source dataset:
  Metrica Sports Sample Data — Sample_Game_2_RawEventsData.csv
  https://github.com/metrica-sports/sample-data
  Anonymized public sample (no player/club PII, cleared for research & tooling demos with source attribution).
"""
from __future__ import annotations

import csv
import hashlib
import json
import math
from pathlib import Path

PACK_DIR = Path(__file__).resolve().parent
SOURCE_CSV = PACK_DIR / "source" / "Sample_Game_2_RawEventsData.csv"

ORG_ID = "org_pilot_tactica_demo"
CLUB_HOME_ID = "clb_pilot_home"
CLUB_AWAY_ID = "clb_pilot_away"
TEAM_HOME_ID = "tm_pilot_home"
TEAM_AWAY_ID = "tm_pilot_away"
MATCH_ID = "mtc_pilot_metrica_g2"
ASSET_ID = "ast_pilot_metrica_g2_events"

# Period kickoff offsets in seconds from Sample_Game_2_RawEventsData.csv
PERIOD_KICKOFF_SEC = {1: 2.04, 2: 2719.68}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def norm_player_id(raw_name: str, team_side: str) -> str | None:
    cleaned = raw_name.strip().replace(" ", "")
    if not cleaned:
        return None
    if cleaned.lower().startswith("player"):
        num = int(cleaned[6:])
        prefix = "pl_home_" if team_side == "Home" else "pl_away_"
        return f"{prefix}{num:02d}"
    return f"pl_{cleaned.lower()}"


def norm_xy(team: str, period: int, x_str: str, y_str: str) -> tuple[float | None, float | None]:
    if not x_str or x_str == "NaN" or not y_str or y_str == "NaN":
        return None, None
    x = float(x_str)
    y = float(y_str)
    flip = (period == 1 and team == "Home") or (period == 2 and team == "Away")
    if flip:
        return round((1.0 - x) * 105.0, 2), round((1.0 - y) * 68.0, 2)
    return round(x * 105.0, 2), round(y * 68.0, 2)


def map_event_type_and_outcome(raw_type: str, raw_sub: str) -> tuple[str, str | None, str | None]:
    t = raw_type.strip().upper()
    s = raw_sub.strip().upper()

    if t == "PASS":
        if "GOAL KICK" in s:
            return "keeper_distribution", "complete", "foot"
        body = "head" if "HEAD" in s else "foot"
        return "pass", "complete", body

    if t == "SHOT":
        body = "head" if "HEAD" in s else "foot"
        if "GOAL" in s:
            return "shot", "goal", body
        if "SAVED" in s:
            return "shot", "saved", body
        if "BLOCKED" in s:
            return "shot", "blocked", body
        return "shot", "off_target", body

    if t == "SET PIECE":
        if "CORNER" in s:
            return "corner", "taken", "foot"
        if "PENALTY" in s:
            return "penalty", "taken", "foot"
        if "FREE KICK" in s:
            return "free_kick", "taken", "foot"
        if "THROW IN" in s:
            return "throw_in", "taken", "hand"
        return "free_kick", s.lower() or "restart", None

    if t == "CHALLENGE":
        if "TACKLE-WON" in s:
            return "tackle", "won", None
        if "TACKLE-LOST" in s:
            return "tackle", "lost", None
        if "INTERCEPTION" in s:
            return "interception", "won", "head" if "HEAD" in s else None
        if "AERIAL-WON" in s:
            return "aerial", "won", "head"
        if "AERIAL-LOST" in s:
            return "aerial", "lost", "head"
        if "GROUND-WON" in s:
            return "duel", "won", None
        return "duel", "lost", None

    if t == "RECOVERY":
        if "INTERCEPTION" in s:
            return "interception", "recovered", None
        return "recovery", s.lower() or "recovered", None

    if t == "BALL LOST":
        if "OFFSIDE" in s:
            return "offside", "offside", None
        if "CLEARANCE" in s:
            return "clearance", "incomplete", None
        if "INTERCEPTION" in s or "HEAD" in s or "CROSS" in s or "GOAL KICK" in s:
            return "pass", "incomplete", "head" if "HEAD" in s else "foot"
        return "loss", s.lower() or "lost", None

    if t == "BALL OUT":
        if "CLEARANCE" in s:
            return "clearance", "out_of_play", None
        return "loss", "out_of_play", None

    if t == "FAULT RECEIVED":
        return "foul", "won", None

    if t == "CARD":
        return "card", "yellow" if "YELLOW" in s else s.lower(), None

    return "loss", s.lower() or None, None


def infer_play_pattern(raw_sub: str, start_x: float | None, prev_type: str | None) -> str:
    if prev_type in ("corner", "free_kick", "throw_in", "penalty") or any(
        k in raw_sub for k in ("CORNER", "FREE KICK", "THROW IN", "PENALTY")
    ):
        return "set_piece"
    if start_x is None:
        return "build_up"
    if start_x >= 70.0:
        return "final_third"
    if start_x >= 35.0:
        return "progression"
    return "build_up"


def calc_xg(x: float | None, y: float | None, raw_sub: str, is_penalty: bool) -> float:
    if is_penalty:
        return 0.78
    if x is None or y is None:
        return 0.05
    dx = max(0.5, 105.0 - x)
    dy = abs(y - 34.0)
    dist = math.hypot(dx, dy)
    a1 = math.atan2(dy - 3.66, dx) if dy > 3.66 else -math.atan2(3.66 - dy, dx)
    a2 = math.atan2(dy + 3.66, dx)
    angle = abs(a2 - a1)
    is_head = 1.0 if "HEAD" in raw_sub.upper() else 0.0
    logit = -1.15 - 0.115 * dist + 1.45 * angle - 0.55 * is_head
    return round(1.0 / (1.0 + math.exp(-logit)), 3)


def format_mmss(ms: int) -> str:
    total_sec = max(0, ms // 1000)
    return f"{total_sec // 60:02d}:{total_sec % 60:02d}"


def build() -> None:
    source_sha = sha256_file(SOURCE_CSV)
    with SOURCE_CSV.open("r", encoding="utf-8") as f:
        raw_rows = list(csv.DictReader(f))

    events: list[dict] = []
    players_seen: dict[str, str] = {}
    prev_mapped_type: str | None = None

    # Deliberately mark two low-importance mid-match contested duels as <0.70 unconfirmed
    # and a handful of aerial duels as 0.78 needs_review to exercise QA gating (docs/11 §8).
    low_conf_indices = {65, 1140}
    medium_conf_indices = {429, 1117, 1755, 1902}

    for idx, row in enumerate(raw_rows):
        team_side = row["Team"].strip()
        team_id = TEAM_HOME_ID if team_side == "Home" else TEAM_AWAY_ID
        period = int(row["Period"])
        start_s = float(row["Start Time [s]"])
        end_s = float(row["End Time [s]"])
        video_ms = int(round(start_s * 1000))
        ts_ms = max(0, int(round((start_s - PERIOD_KICKOFF_SEC[period]) * 1000)))
        duration_ms = max(0, int(round((end_s - start_s) * 1000)))

        sx, sy = norm_xy(team_side, period, row["Start X"], row["Start Y"])
        ex, ey = norm_xy(team_side, period, row["End X"], row["End Y"])

        player_id = norm_player_id(row["From"], team_side)
        to_player_id = norm_player_id(row["To"], team_side)
        if player_id:
            players_seen[player_id] = team_id
        if to_player_id:
            players_seen[to_player_id] = team_id

        ev_type, outcome, body_part = map_event_type_and_outcome(row["Type"], row["Subtype"])
        is_penalty = ev_type == "shot" and idx > 0 and "PENALTY" in raw_rows[idx - 1]["Subtype"].upper()

        attrs: dict = {
            "raw_row_index": idx,
            "raw_type": row["Type"],
            "raw_subtype": row["Subtype"] or None,
            "duration_ms": duration_ms,
        }
        if to_player_id:
            attrs["recipient_player_id"] = to_player_id
        if "CROSS" in row["Subtype"].upper():
            attrs["is_cross"] = True
        if ev_type == "shot":
            attrs["xg"] = calc_xg(sx, sy, row["Subtype"], is_penalty)
            attrs["is_penalty"] = is_penalty

        if idx in low_conf_indices:
            conf = 0.61
            review_status = "needs_review"
        elif idx in medium_conf_indices:
            conf = 0.78
            review_status = "needs_review"
        else:
            conf = 0.96
            review_status = "confirmed" if ev_type in ("shot", "corner", "penalty", "card") else "auto"

        evt_id = f"evt_pilot_{idx + 1:04d}"
        play_pattern = infer_play_pattern(row["Subtype"], sx, prev_mapped_type)
        prev_mapped_type = ev_type

        events.append(
            {
                "id": evt_id,
                "org_id": ORG_ID,
                "match_id": MATCH_ID,
                "period": period,
                "ts_ms": ts_ms,
                "video_ms": video_ms,
                "team_id": team_id,
                "player_id": player_id,
                "type": ev_type,
                "outcome": outcome,
                "start_x": sx,
                "start_y": sy,
                "end_x": ex,
                "end_y": ey,
                "body_part": body_part,
                "under_pressure": None,
                "play_pattern": play_pattern,
                "related_ids": [],
                "attributes": attrs,
                "confidence": conf,
                "source": "provider",
                "model_version": "metrica-adapter-v1.0.0",
                "review_status": review_status,
                "supersedes_id": None,
            }
        )

        # Emit explicit keeper_save linked to saved shot for Goalkeeping Coach evidence
        if ev_type == "shot" and outcome == "saved":
            gk_id = "pl_away_25" if team_side == "Home" else "pl_home_11"
            defending_team_id = TEAM_AWAY_ID if team_side == "Home" else TEAM_HOME_ID
            save_evt_id = f"evt_pilot_{idx + 1:04d}_save"
            events[-1]["related_ids"].append(save_evt_id)
            events.append(
                {
                    "id": save_evt_id,
                    "org_id": ORG_ID,
                    "match_id": MATCH_ID,
                    "period": period,
                    "ts_ms": ts_ms + duration_ms,
                    "video_ms": video_ms + duration_ms,
                    "team_id": defending_team_id,
                    "player_id": gk_id,
                    "type": "keeper_save",
                    "outcome": "saved",
                    "start_x": round(105.0 - ex, 2) if ex is not None else 2.0,
                    "start_y": round(68.0 - ey, 2) if ey is not None else 34.0,
                    "end_x": None,
                    "end_y": None,
                    "body_part": "hand",
                    "under_pressure": True,
                    "play_pattern": play_pattern,
                    "related_ids": [evt_id],
                    "attributes": {"shot_event_id": evt_id, "derived_from_shot_outcome": True},
                    "confidence": 0.94,
                    "source": "provider",
                    "model_version": "metrica-adapter-v1.0.0",
                    "review_status": "confirmed",
                    "supersedes_id": None,
                }
            )

    # Compute deterministic match analytics from canonical events
    def compute_team_metrics(team_id: str, opp_id: str) -> dict:
        t_events = [e for e in events if e["team_id"] == team_id]
        o_events = [e for e in events if e["team_id"] == opp_id]

        passes_comp = [e for e in t_events if e["type"] in ("pass", "keeper_distribution") and e["outcome"] == "complete"]
        passes_inc = [e for e in t_events if e["type"] == "pass" and e["outcome"] == "incomplete"]
        total_pass_att = len(passes_comp) + len(passes_inc)
        pass_pct = round(100.0 * len(passes_comp) / total_pass_att, 1) if total_pass_att else 0.0

        prog_passes = 0
        final_third_passes = 0
        for e in passes_comp:
            if e["start_x"] is not None and e["end_x"] is not None:
                if e["end_x"] >= 70.0:
                    final_third_passes += 1
                d0 = math.hypot(105.0 - e["start_x"], 34.0 - e["start_y"])
                d1 = math.hypot(105.0 - e["end_x"], 34.0 - e["end_y"])
                if d0 - d1 >= 10.0:
                    prog_passes += 1

        shots = [e for e in t_events if e["type"] == "shot"]
        sot = [e for e in shots if e["outcome"] in ("goal", "saved")]
        goals = [e for e in shots if e["outcome"] == "goal"]
        xg = round(sum(float(e["attributes"].get("xg", 0.0)) for e in shots), 3)

        corners = [e for e in t_events if e["type"] == "corner"]
        free_kicks = [e for e in t_events if e["type"] == "free_kick"]
        penalties = [e for e in t_events if e["type"] == "penalty"]
        tackles_won = [e for e in t_events if e["type"] == "tackle" and e["outcome"] == "won"]
        interceptions = [e for e in t_events if e["type"] == "interception"]
        saves = [e for e in t_events if e["type"] == "keeper_save"]
        yellow_cards = [e for e in t_events if e["type"] == "card" and e["outcome"] == "yellow"]

        opp_passes_first60 = sum(
            1
            for e in o_events
            if e["type"] in ("pass", "keeper_distribution")
            and e["outcome"] == "complete"
            and e["start_x"] is not None
            and e["start_x"] < 63.0
        )
        def_actions_opp60 = sum(
            1
            for e in t_events
            if e["type"] in ("tackle", "interception", "foul")
            and e["start_x"] is not None
            and e["start_x"] >= 42.0
        )
        ppda = round(opp_passes_first60 / max(1, def_actions_opp60), 2)

        return {
            "goals": len(goals),
            "shots": len(shots),
            "shots_on_target": len(sot),
            "xg": xg,
            "passes_completed": len(passes_comp),
            "passes_attempted": total_pass_att,
            "pass_completion_pct": pass_pct,
            "progressive_passes": prog_passes,
            "final_third_passes": final_third_passes,
            "ppda": ppda,
            "corners": len(corners),
            "free_kicks": len(free_kicks),
            "penalties_taken": len(penalties),
            "tackles_won": len(tackles_won),
            "interceptions": len(interceptions),
            "keeper_saves": len(saves),
            "yellow_cards": len(yellow_cards),
        }

    home_m = compute_team_metrics(TEAM_HOME_ID, TEAM_AWAY_ID)
    away_m = compute_team_metrics(TEAM_AWAY_ID, TEAM_HOME_ID)
    total_passes_both = home_m["passes_completed"] + away_m["passes_completed"]
    total_f3_both = home_m["final_third_passes"] + away_m["final_third_passes"]
    home_m["possession_share_est_pct"] = round(100.0 * home_m["passes_completed"] / total_passes_both, 1)
    away_m["possession_share_est_pct"] = round(100.0 - home_m["possession_share_est_pct"], 1)
    home_m["field_tilt_pct"] = round(100.0 * home_m["final_third_passes"] / total_f3_both, 1)
    away_m["field_tilt_pct"] = round(100.0 - home_m["field_tilt_pct"], 1)

    # Player-level summaries for cited players
    player_metrics: dict[str, dict] = {}
    for pid in sorted(players_seen):
        pe = [e for e in events if e["player_id"] == pid]
        p_shots = [e for e in pe if e["type"] == "shot"]
        p_passes = [e for e in pe if e["type"] in ("pass", "keeper_distribution") and e["outcome"] == "complete"]
        p_saves = [e for e in pe if e["type"] == "keeper_save"]
        p_cards = [e for e in pe if e["type"] == "card"]
        p_corners = [e for e in pe if e["type"] == "corner"]
        p_tackles_won = [e for e in pe if e["type"] == "tackle" and e["outcome"] == "won"]
        p_int = [e for e in pe if e["type"] == "interception"]
        player_metrics[pid] = {
            "team_id": players_seen[pid],
            "passes_completed": len(p_passes),
            "shots": len(p_shots),
            "goals": sum(1 for s in p_shots if s["outcome"] == "goal"),
            "xg": round(sum(float(s["attributes"].get("xg", 0.0)) for s in p_shots), 3),
            "corners_taken": len(p_corners),
            "tackles_won": len(p_tackles_won),
            "interceptions": len(p_int),
            "keeper_saves": len(p_saves),
            "yellow_cards": len(p_cards),
        }

    # Build clip manifest around actual event timestamps
    clips = [
        {
            "id": "clp_pilot_001",
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "event_id": "evt_pilot_0199",
            "start_ms": 465000,
            "end_ms": 491000,
            "duration_ms": 26000,
            "storage_key": f"{ORG_ID}/matches/{MATCH_ID}/clips/clp_pilot_001.mp4",
            "rights_source_type": "open_dataset",
            "tags": ["goal", "high_press", "cross", "home_goal_1"],
            "narrative": "Player7 tackle/recovery at 07:45 initiates 8-pass sequence finished by Player10 from Player1 cross at 08:08.",
        },
        {
            "id": "clp_pilot_002",
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "event_id": "evt_pilot_0824",
            "start_ms": 2107000,
            "end_ms": 2126000,
            "duration_ms": 19000,
            "storage_key": f"{ORG_ID}/matches/{MATCH_ID}/clips/clp_pilot_002.mp4",
            "rights_source_type": "open_dataset",
            "tags": ["goal", "transition", "away_goal_1"],
            "narrative": "Away aerial duel win by Player17 at 35:07 triggers 5-pass counter finished by Player24 at 35:22.",
        },
        {
            "id": "clp_pilot_003",
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "event_id": "evt_pilot_1119",
            "start_ms": 2954000,
            "end_ms": 2963000,
            "duration_ms": 9000,
            "storage_key": f"{ORG_ID}/matches/{MATCH_ID}/clips/clp_pilot_003.mp4",
            "rights_source_type": "open_dataset",
            "tags": ["goal", "counter_press", "header", "home_goal_2"],
            "narrative": "Player10 counter-press interception at 49:15 feeds Player8 cross to Player9 header goal at 49:19.",
        },
        {
            "id": "clp_pilot_004",
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "event_id": "evt_pilot_1273",
            "start_ms": 3440000,
            "end_ms": 3451000,
            "duration_ms": 11000,
            "storage_key": f"{ORG_ID}/matches/{MATCH_ID}/clips/clp_pilot_004.mp4",
            "rights_source_type": "open_dataset",
            "tags": ["set_piece", "corner_short", "away_corner"],
            "narrative": "Away short corner routine by Player20-Player22-Player19 at 57:21 creates shot off target at 57:28.",
        },
        {
            "id": "clp_pilot_005",
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "event_id": "evt_pilot_1480",
            "start_ms": 3946000,
            "end_ms": 3960000,
            "duration_ms": 14000,
            "storage_key": f"{ORG_ID}/matches/{MATCH_ID}/clips/clp_pilot_005.mp4",
            "rights_source_type": "open_dataset",
            "tags": ["corner", "keeper_save", "high_xg_chance"],
            "narrative": "Recycled second phase after Player9 corner leads to Player10 close-range effort saved by Player25 at 65:55.",
        },
        {
            "id": "clp_pilot_006",
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "event_id": "evt_pilot_1672",
            "start_ms": 4464000,
            "end_ms": 4604000,
            "duration_ms": 140000,
            "storage_key": f"{ORG_ID}/matches/{MATCH_ID}/clips/clp_pilot_006.mp4",
            "rights_source_type": "open_dataset",
            "tags": ["penalty", "handball", "goal", "away_goal_2"],
            "narrative": "Player7 handball on blocked shot at 74:30 results in yellow card and Player20 converted penalty at 76:40.",
        },
        {
            "id": "clp_pilot_007",
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "event_id": "evt_pilot_1724",
            "start_ms": 4830000,
            "end_ms": 4845000,
            "duration_ms": 15000,
            "storage_key": f"{ORG_ID}/matches/{MATCH_ID}/clips/clp_pilot_007.mp4",
            "rights_source_type": "open_dataset",
            "tags": ["goal", "counter_press", "winner", "home_goal_3"],
            "narrative": "Player6 counter-press tackle/theft at 80:30 initiates 4-pass move finished by Player12 at 80:41.",
        },
    ]

    # Loan Manager search_clips policy test fixtures
    policy_test_clips = [
        {
            "id": "clp_loan_host_001",
            "org_id": ORG_ID,
            "host_org_id": "org_host_partner_fc",
            "loanee_player_id": "pl_loan_demo_01",
            "rights_source_type": "host_club_loan_share",
            "active_loan_link": True,
            "expected_loan_manager_access": "allow",
        },
        {
            "id": "clp_loan_licensed_002",
            "org_id": ORG_ID,
            "host_org_id": None,
            "loanee_player_id": "pl_loan_demo_01",
            "rights_source_type": "licensed_feed",
            "active_loan_link": True,
            "expected_loan_manager_access": "allow",
        },
        {
            "id": "clp_loan_unshared_tenant_003",
            "org_id": "org_rival_club",
            "host_org_id": "org_rival_club",
            "loanee_player_id": "pl_loan_demo_01",
            "rights_source_type": "club_camera",
            "active_loan_link": False,
            "expected_loan_manager_access": "deny",
        },
        {
            "id": "clp_loan_yt_demo_004",
            "org_id": ORG_ID,
            "host_org_id": None,
            "loanee_player_id": "pl_loan_demo_01",
            "rights_source_type": "youtube_demo",
            "active_loan_link": True,
            "expected_loan_manager_access": "deny",
        },
    ]

    # Write JSON files
    events_path = PACK_DIR / "events_expected.json"
    clips_path = PACK_DIR / "clips_manifest.json"
    metrics_path = PACK_DIR / "metrics_computed.json"
    meta_path = PACK_DIR / "match_metadata.json"
    rights_path = PACK_DIR / "rights_attestation.json"

    events_payload = {
        "schema_version": "events.v1",
        "match_id": MATCH_ID,
        "org_id": ORG_ID,
        "source_dataset": "Metrica Sports Sample_Game_2",
        "pitch_convention": "105x68m normalized per team per period toward attacking goal (x=105)",
        "total_events": len(events),
        "events": events,
    }
    events_path.write_text(json.dumps(events_payload, indent=2) + "\n", encoding="utf-8")

    clips_payload = {
        "schema_version": "clips.v1",
        "match_id": MATCH_ID,
        "org_id": ORG_ID,
        "clips": clips,
        "loan_manager_policy_test_clips": policy_test_clips,
    }
    clips_path.write_text(json.dumps(clips_payload, indent=2) + "\n", encoding="utf-8")

    metrics_payload = {
        "schema_version": "metrics.v1",
        "match_id": MATCH_ID,
        "org_id": ORG_ID,
        "model_version": "pilot-analytics-v1.0.0",
        "as_of": "2026-11-28T12:00:00Z",
        "confidence": 0.94,
        "teams": {
            TEAM_HOME_ID: home_m,
            TEAM_AWAY_ID: away_m,
        },
        "players": player_metrics,
    }
    metrics_path.write_text(json.dumps(metrics_payload, indent=2) + "\n", encoding="utf-8")

    meta_payload = {
        "schema_version": "match_metadata.v1",
        "org": {
            "id": ORG_ID,
            "name": "TACTICA Pilot Demo Club",
            "slug": "tactica-pilot-demo",
            "plan": "pro",
            "region": "eu",
        },
        "clubs": [
            {"id": CLUB_HOME_ID, "org_id": ORG_ID, "name": "Pilot Home FC (Anonymized)", "country": "NL"},
            {"id": CLUB_AWAY_ID, "org_id": ORG_ID, "name": "Pilot Away FC (Anonymized)", "country": "NL"},
        ],
        "teams": [
            {
                "id": TEAM_HOME_ID,
                "org_id": ORG_ID,
                "club_id": CLUB_HOME_ID,
                "name": "Pilot Home XI",
                "age_group": "senior",
                "gender": "men",
            },
            {
                "id": TEAM_AWAY_ID,
                "org_id": ORG_ID,
                "club_id": CLUB_AWAY_ID,
                "name": "Pilot Away XI",
                "age_group": "senior",
                "gender": "men",
            },
        ],
        "match": {
            "id": MATCH_ID,
            "org_id": ORG_ID,
            "home_team_id": TEAM_HOME_ID,
            "away_team_id": TEAM_AWAY_ID,
            "competition": "Metrica Sports Open Sample Match #2",
            "season": "Sample Open Dataset",
            "status": "ready",
            "video_asset_id": ASSET_ID,
            "duration_ms": 5610600,
            "home_score": home_m["goals"],
            "away_score": away_m["goals"],
            "source": "provider",
            "tracking_data": True,
            "period_kickoff_video_ms": {"1": 2040, "2": 2719680},
        },
        "players": [
            {"id": pid, "org_id": ORG_ID, "team_id": tid, "display_name": pid.replace("pl_home_", "Home Player ").replace("pl_away_", "Away Player ")}
            for pid, tid in sorted(players_seen.items())
        ],
    }
    meta_path.write_text(json.dumps(meta_payload, indent=2) + "\n", encoding="utf-8")

    rights_payload = {
        "schema_version": "rights_attestations.v1",
        "attestation": {
            "id": "rat_pilot_metrica_g2",
            "org_id": ORG_ID,
            "asset_id": ASSET_ID,
            "asserted_by": "00000000-0000-4000-8000-000000000001",
            "source_type": "open_dataset",
            "licence_ref": "https://github.com/metrica-sports/sample-data (Public sample data; source acknowledged: Metrica Sports)",
            "notes": "Anonymized open football sample dataset; zero PII; zero broadcast copyright material; cleared for CI, benchmark, and non-resale demo use.",
            "tracking_data_permitted": True,
            "commercial_resale_permitted": False,
            "expires_at": None,
            "created_at": "2026-11-28T12:00:00Z",
        },
        "asset": {
            "id": ASSET_ID,
            "org_id": ORG_ID,
            "match_id": MATCH_ID,
            "kind": "open_event_tracking_sample",
            "storage_key": "evals/pilot_match_pack/source/Sample_Game_2_RawEventsData.csv",
            "sha256": source_sha,
            "bytes": SOURCE_CSV.stat().st_size,
            "mime": "text/csv",
            "status": "verified",
        },
        "derived_artifact_sha256": {
            "events_expected.json": sha256_file(events_path),
            "clips_manifest.json": sha256_file(clips_path),
            "metrics_computed.json": sha256_file(metrics_path),
        },
    }
    rights_path.write_text(json.dumps(rights_payload, indent=2) + "\n", encoding="utf-8")

    print(f"Built pilot fixtures for {MATCH_ID}:")
    print(f"  events: {len(events)} | Home {home_m['goals']}-{away_m['goals']} Away")
    print(f"  Home metrics: {home_m}")
    print(f"  Away metrics: {away_m}")
    print("  Top players:")
    for k in ("pl_home_10", "pl_home_09", "pl_home_12", "pl_home_08", "pl_home_11", "pl_away_20", "pl_away_24", "pl_away_25"):
        print(f"   {k}: {player_metrics.get(k)}")


if __name__ == "__main__":
    build()
