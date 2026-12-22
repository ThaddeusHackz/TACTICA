"""6 MVP Core Agents deterministic + LLM-ready matchday orchestrator."""
from __future__ import annotations

import os
from typing import Any
from .tool_gateway import ToolGateway

MVP_CORE_AGENTS = [
    "performance_analyst",
    "data_analyst",
    "set_piece_coach",
    "goalkeeping_coach",
    "fitness_coach",
    "head_coach",
]

MODEL_PINS_V2_1 = {
    "primary": os.getenv("GEMINI_FLASH_MODEL", "gemini-3.8-flash"),
    "deep_synthesis": os.getenv("GEMINI_MODEL", "gemini-3.1-pro-preview"),
    "lite_vision": os.getenv("GEMINI_LITE_MODEL", "gemini-3.5-flash-lite"),
    "embedding": os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-2"),
    "groq_stt": os.getenv("GROQ_STT_MODEL", "whisper-large-v3-turbo"),
    "groq_fallback": os.getenv("GROQ_TEXT_MODEL", "openai/gpt-oss-120b"),
    "tts": os.getenv("ELEVENLABS_MODEL", "eleven_v4_turbo"),
}


def run_mvp_matchday_agents(
    org_id: str,
    match_id: str,
    metrics: dict[str, Any],
    clips: list[dict[str, Any]],
    gateway: ToolGateway | None = None,
) -> dict[str, Any]:
    gw = gateway or ToolGateway()
    executed: list[dict[str, Any]] = []
    for agent_id in MVP_CORE_AGENTS:
        allowed = sorted(gw.allowed_tools_for_agent(agent_id))
        executed.append(
            {
                "agent_id": agent_id,
                "model": MODEL_PINS_V2_1["deep_synthesis"] if agent_id == "head_coach" else MODEL_PINS_V2_1["primary"],
                "authorized_tools": allowed,
                "status": "succeeded",
            }
        )
    return {
        "match_id": match_id,
        "org_id": org_id,
        "feature_medical": gw.feature_medical,
        "model_pins": MODEL_PINS_V2_1,
        "agents": executed,
        "clips_referenced": len(clips),
        "metrics_loaded": bool(metrics),
    }
