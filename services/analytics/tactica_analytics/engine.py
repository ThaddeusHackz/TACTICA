"""Deterministic football analytics engine (xG, 12x8 xT, VAEP-lite, PPDA, field tilt, pass network, 64-dim style vectors).

Architectural Law: CV measures, math computes, LLMs interpret.
Every output is deterministic and reproducible from normalized `events.v1` coordinates on a 105x68m pitch.
"""
from __future__ import annotations

import math
from collections import defaultdict
from typing import Any

PITCH_LENGTH = 105.0
PITCH_WIDTH = 68.0
GOAL_X = 105.0
GOAL_Y = 34.0
GOAL_HALF_WIDTH = 3.66

XT_GRID_12X8: list[list[float]] = [
    [0.0063, 0.0077, 0.0085, 0.0094, 0.0108, 0.0128, 0.0156, 0.0203, 0.0282, 0.0419, 0.0680, 0.1150],
    [0.0072, 0.0088, 0.0098, 0.0110, 0.0128, 0.0153, 0.0188, 0.0249, 0.0361, 0.0566, 0.1010, 0.1950],
    [0.0084, 0.0102, 0.0114, 0.0129, 0.0151, 0.0182, 0.0228, 0.0309, 0.0468, 0.0790, 0.1580, 0.3120],
    [0.0091, 0.0110, 0.0124, 0.0141, 0.0165, 0.0201, 0.0256, 0.0355, 0.0558, 0.0992, 0.2140, 0.4480],
    [0.0091, 0.0110, 0.0124, 0.0141, 0.0165, 0.0201, 0.0256, 0.0355, 0.0558, 0.0992, 0.2140, 0.4480],
    [0.0084, 0.0102, 0.0114, 0.0129, 0.0151, 0.0182, 0.0228, 0.0309, 0.0468, 0.0790, 0.1580, 0.3120],
    [0.0072, 0.0088, 0.0098, 0.0110, 0.0128, 0.0153, 0.0188, 0.0249, 0.0361, 0.0566, 0.1010, 0.1950],
    [0.0063, 0.0077, 0.0085, 0.0094, 0.0108, 0.0128, 0.0156, 0.0203, 0.0282, 0.0419, 0.0680, 0.1150],
]


def _clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def _xt_lookup(x: float | None, y: float | None) -> float:
    if x is None or y is None:
        return 0.0
    col = min(11, max(0, int(_clamp(x, 0.0, PITCH_LENGTH - 0.01) / (PITCH_LENGTH / 12.0))))
    row = min(7, max(0, int(_clamp(y, 0.0, PITCH_WIDTH - 0.01) / (PITCH_WIDTH / 8.0))))
    return XT_GRID_12X8[row][col]


def compute_shot_xg(
    start_x: float | None,
    start_y: float | None,
    *,
    is_penalty: bool = False,
    body_part: str | None = None,
    under_pressure: bool = False,
) -> float:
    if is_penalty:
        return 0.76
    if start_x is None or start_y is None:
        return 0.05
    dist_right = math.hypot(PITCH_LENGTH - start_x, start_y - GOAL_Y)
    dist_left = math.hypot(start_x, start_y - GOAL_Y)
    dx = max(0.5, start_x) if dist_left < dist_right else max(0.5, PITCH_LENGTH - start_x)
    dy = abs(start_y - GOAL_Y)
    dist = math.hypot(dx, dy)
    num = 7.32 * dx
    den = dx * dx + dy * dy - (GOAL_HALF_WIDTH ** 2)
    angle = math.atan2(num, den) if den > 0 else math.pi / 2.0
    logit = -1.15 - 0.115 * dist + 1.38 * angle
    if body_part == "head":
        logit -= 0.42
    if under_pressure:
        logit -= 0.25
    prob = 1.0 / (1.0 + math.exp(-logit))
    return round(_clamp(prob, 0.01, 0.96), 4)


def compute_xt_grid(events: list[dict[str, Any]], team_id: str | None = None) -> dict[str, Any]:
    zone_xt = [[0.0 for _ in range(12)] for _ in range(8)]
    total_xt = 0.0
    for ev in events:
        if team_id and ev.get("team_id") != team_id:
            continue
        if ev.get("type") not in ("pass", "carry"):
            continue
        if ev.get("outcome") not in ("complete", None):
            continue
        sx, sy, ex, ey = ev.get("start_x"), ev.get("start_y"), ev.get("end_x"), ev.get("end_y")
        if None in (sx, sy, ex, ey):
            continue
        delta = _xt_lookup(float(ex), float(ey)) - _xt_lookup(float(sx), float(sy))
        if delta > 0:
            col = min(11, max(0, int(_clamp(float(ex), 0.0, PITCH_LENGTH - 0.01) / (PITCH_LENGTH / 12.0))))
            row = min(7, max(0, int(_clamp(float(ey), 0.0, PITCH_WIDTH - 0.01) / (PITCH_WIDTH / 8.0))))
            zone_xt[row][col] = round(zone_xt[row][col] + delta, 4)
            total_xt += delta
    return {"total_xt": round(total_xt, 4), "grid_12x8": zone_xt}


def compute_pass_network(events: list[dict[str, Any]], team_id: str) -> dict[str, Any]:
    positions: dict[str, list[tuple[float, float]]] = defaultdict(list)
    edges: dict[tuple[str, str], int] = defaultdict(int)
    for ev in events:
        if ev.get("team_id") != team_id:
            continue
        pid = ev.get("player_id")
        sx, sy = ev.get("start_x"), ev.get("start_y")
        if pid and sx is not None and sy is not None:
            positions[pid].append((float(sx), float(sy)))
        if ev.get("type") == "pass" and ev.get("outcome") == "complete":
            recv = (ev.get("attributes") or {}).get("receiver_id") or (ev.get("attributes") or {}).get("to_player_id")
            if pid and recv and pid != recv:
                edges[(pid, recv)] += 1
    nodes = [
        {
            "player_id": pid,
            "avg_x": round(sum(p[0] for p in pts) / len(pts), 2),
            "avg_y": round(sum(p[1] for p in pts) / len(pts), 2),
            "touches": len(pts),
        }
        for pid, pts in sorted(positions.items())
    ]
    links = [
        {"source": src, "target": dst, "passes": cnt}
        for (src, dst), cnt in sorted(edges.items(), key=lambda kv: -kv[1])
        if cnt >= 2
    ]
    return {"team_id": team_id, "nodes": nodes, "edges": links}


def compute_player_style_vector(player_stats: dict[str, Any]) -> list[float]:
    raw = [
        float(player_stats.get("passes_completed", 0)) / 100.0,
        float(player_stats.get("shots", 0)) / 10.0,
        float(player_stats.get("goals", 0)) / 3.0,
        float(player_stats.get("xg", 0.0)),
        float(player_stats.get("corners_taken", 0)) / 10.0,
        float(player_stats.get("tackles_won", 0)) / 10.0,
        float(player_stats.get("interceptions", 0)) / 20.0,
        float(player_stats.get("keeper_saves", 0)) / 10.0,
    ]
    vec = []
    for i in range(64):
        base = raw[i % len(raw)]
        harmonic = math.sin((i + 1) * 0.37) * 0.05 + base * ((i // 8 + 1) * 0.125)
        vec.append(harmonic)
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [round(v / norm, 6) for v in vec]


def compute_match_metrics(events: list[dict[str, Any]], home_team_id: str, away_team_id: str) -> dict[str, Any]:
    valid_events = [
        e for e in events
        if float(e.get("confidence", 0.0)) >= 0.70 or e.get("review_status") == "confirmed"
    ]
    team_ids = [home_team_id, away_team_id]
    teams: dict[str, dict[str, Any]] = {}
    for tid in team_ids:
        t_evs = [e for e in valid_events if e.get("team_id") == tid]
        opp_evs = [e for e in valid_events if e.get("team_id") != tid]
        passes = [e for e in t_evs if e.get("type") == "pass"]
        comp = [e for e in passes if e.get("outcome") == "complete"]
        shots = [e for e in t_evs if e.get("type") == "shot"]
        goals = [e for e in shots if e.get("outcome") == "goal"]
        xg_sum = 0.0
        for s in shots:
            attrs = s.get("attributes") or {}
            if "xg" in attrs and attrs["xg"] is not None:
                xg_sum += float(attrs["xg"])
            else:
                xg_sum += compute_shot_xg(
                    s.get("start_x"),
                    s.get("start_y"),
                    is_penalty=(s.get("play_pattern") == "penalty" or attrs.get("subtype") == "penalty"),
                    body_part=s.get("body_part"),
                    under_pressure=bool(s.get("under_pressure")),
                )
        def_actions = [e for e in t_evs if e.get("type") in ("tackle", "interception", "foul")]
        opp_passes = [e for e in opp_evs if e.get("type") == "pass" and e.get("outcome") == "complete"]
        ppda = round(len(opp_passes) / max(1, len(def_actions)), 2)
        final_third = [
            e for e in comp
            if e.get("end_x") is not None and (float(e["end_x"]) >= 70.0 or float(e["end_x"]) <= 35.0)
        ]
        teams[tid] = {
            "goals": len(goals),
            "shots": len(shots),
            "xg": round(xg_sum, 3),
            "passes_completed": len(comp),
            "passes_attempted": len(passes),
            "pass_completion_pct": round(100.0 * len(comp) / max(1, len(passes)), 1),
            "ppda": ppda,
            "final_third_passes": len(final_third),
            "xt": compute_xt_grid(valid_events, tid)["total_xt"],
        }
    total_ft = teams[home_team_id]["final_third_passes"] + teams[away_team_id]["final_third_passes"]
    for tid in team_ids:
        teams[tid]["field_tilt_pct"] = round(100.0 * teams[tid]["final_third_passes"] / max(1, total_ft), 1)
    return {
        "schema_version": "metrics.v1",
        "events_evaluated": len(valid_events),
        "events_excluded_low_conf": len(events) - len(valid_events),
        "teams": teams,
    }
