"""Zero Traceability = Zero Claim validators for TACTICA agent outputs."""
from __future__ import annotations

import re
from typing import Any

CITATION_PATTERN = re.compile(r"\[(E:[^\]]+|M:[^\]]+|C:[^\]]+|S:[^\]]+)\]")
HEDGING_MARKERS = ("medium-confidence", "low-confidence", "pending qa", "uncertain", "tentative", "hedged")


def validate_citations(claims: list[dict[str, Any]], valid_event_ids: set[str], valid_clip_ids: set[str]) -> dict[str, Any]:
    errors: list[str] = []
    for idx, item in enumerate(claims):
        text = str(item.get("claim") or item.get("text") or "")
        matches = CITATION_PATTERN.findall(text)
        explicit = item.get("citations") or []
        all_refs = list(matches) + [str(c) for c in explicit]
        if not all_refs:
            errors.append(f"Claim #{idx} lacks inline evidence citation [E:]/[M:]/[C:]/[S:]")
            continue
        for ref in all_refs:
            if ref.startswith("E:"):
                eid = ref[2:].strip()
                if valid_event_ids and eid not in valid_event_ids:
                    errors.append(f"Claim #{idx} cites unknown event_id '{eid}'")
            elif ref.startswith("C:"):
                cid = ref[2:].split("@")[0].strip()
                if valid_clip_ids and cid not in valid_clip_ids:
                    errors.append(f"Claim #{idx} cites unknown clip_id '{cid}'")
    return {"passed": len(errors) == 0, "error_count": len(errors), "errors": errors}


def validate_confidence_gate(
    claims: list[dict[str, Any]],
    events_by_id: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    violations: list[str] = []
    for idx, item in enumerate(claims):
        text = str(item.get("claim") or item.get("text") or "")
        lower = text.lower()
        refs = CITATION_PATTERN.findall(text)
        for ref in refs:
            if not ref.startswith("E:"):
                continue
            eid = ref[2:].strip()
            ev = events_by_id.get(eid)
            if not ev:
                continue
            conf = float(ev.get("confidence", 1.0))
            status = str(ev.get("review_status", "auto"))
            if conf < 0.70 and status != "confirmed":
                violations.append(f"Claim #{idx} leaks blocked low-confidence event '{eid}' (conf={conf}, status={status})")
            elif 0.70 <= conf < 0.90 and status != "confirmed":
                if not any(m in lower for m in HEDGING_MARKERS):
                    violations.append(f"Claim #{idx} cites medium-confidence event '{eid}' (conf={conf}) without hedging")
    return {"passed": len(violations) == 0, "violation_count": len(violations), "violations": violations}


def validate_numeric_grounding(text: str, allowed_numbers: set[str]) -> dict[str, Any]:
    found = re.findall(r"\b\d+\.\d+\b", text)
    ungrounded = [n for n in found if n not in allowed_numbers]
    return {"passed": len(ungrounded) == 0, "ungrounded": ungrounded}
