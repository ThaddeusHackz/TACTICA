#!/usr/bin/env python3
"""TACTICA Tier-0 & AI Provider Environment Smoke Tester."""
from __future__ import annotations

import os
import sys

REQUIRED_GROUPS = {
    "Supabase (EU Postgres + Auth)": ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"],
    "Cloudflare R2 (EU Zero-Egress Media)": ["CLOUDFLARE_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"],
    "Upstash Redis (EU Queues & 24h Cache)": ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
    "AI Core (Gemini v2.1 + Groq + ElevenLabs + Tavily)": ["GEMINI_API_KEY", "GROQ_API_KEY", "ELEVENLABS_API_KEY", "TAVILY_API_KEY"],
    "Observability & Email": ["SENTRY_DSN", "RESEND_API_KEY"],
    "Context Weather": ["OPENWEATHER_API_KEY"],
}

FORBIDDEN_MODELS = {
    "gemini-3-pro-preview",
    "gemini-3.1-flash-lite-preview",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "llama-3.3-70b-versatile",
}


def main() -> int:
    missing = 0
    print("=== TACTICA Environment Readiness Audit ===\n")
    for group, keys in REQUIRED_GROUPS.items():
        present = [k for k in keys if os.getenv(k) and not os.getenv(k, "").startswith("replace_")]
        status = "PASS" if len(present) == len(keys) else "MISSING"
        if status != "PASS":
            missing += len(keys) - len(present)
        print(f"[{status:7}] {group}: {len(present)}/{len(keys)} set")

    has_football = bool(os.getenv("APIFOOTBALL_KEY") or os.getenv("RAPIDAPI_KEY"))
    print(f"[{'PASS' if has_football else 'MISSING':7}] API-Football (APIFOOTBALL_KEY or RAPIDAPI_KEY)")
    if not has_football:
        missing += 1

    bad_models = []
    for var in ("GEMINI_MODEL", "GEMINI_FLASH_MODEL", "GEMINI_LITE_MODEL", "GROQ_TEXT_MODEL"):
        val = os.getenv(var, "")
        if val in FORBIDDEN_MODELS:
            bad_models.append(f"{var}={val}")
    if bad_models:
        print(f"[FAIL   ] Forbidden shut-down model pins detected: {', '.join(bad_models)}")
        return 1

    med = os.getenv("FEATURE_MEDICAL", "false").lower()
    print(f"[INFO   ] FEATURE_MEDICAL={med} (must remain false until Art. 9 DPIA + clinician sign-off)")
    print(f"[INFO   ] MVP_ENABLE_PA_WEB_SEARCH={os.getenv('MVP_ENABLE_PA_WEB_SEARCH', 'false').lower()}")
    print(f"\nSummary: {missing} env variable(s) not yet configured in current shell.")
    return 0 if missing == 0 else 2


if __name__ == "__main__":
    sys.exit(main())
