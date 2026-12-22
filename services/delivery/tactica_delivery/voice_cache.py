"""SHA-256 content-hashed voice brief cache keys for ElevenLabs R2 delivery (zero duplicate TTS spend)."""
from __future__ import annotations

import hashlib


def compute_voice_cache_key(org_id: str, voice_id: str, model_id: str, script_text: str) -> tuple[str, str]:
    normalized = " ".join(script_text.strip().split())
    digest = hashlib.sha256(f"{voice_id}:{model_id}:{normalized}".encode("utf-8")).hexdigest()
    r2_key = f"{org_id}/voice-briefs/{voice_id}/{digest}.mp3"
    return digest, r2_key
