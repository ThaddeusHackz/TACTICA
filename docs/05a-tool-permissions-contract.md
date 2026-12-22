# 05a — Tool-Permissions Contract & Agent Registry Reconciliation

> **Version:** 1.0  
> **Updated:** 2026-11-28  
> **Source of Truth:** `config/tools.yaml` + `config/roles.yaml` (must remain in 1:1 intersection)  
> **Scope:** Governs every tool call across all 19 TACTICA role agents, 2 system agents (`citation_validator`, `chat_router`), and the post-approval delivery pipeline.

---

## 1. Resolution: `loan_manager` + `search_clips` (Licensed Host-Club Clips Decision)

### 1.1 The Mismatch Found
- `prompts/agents-complete-19-roles.md` (`## 19. Loan Manager`) instructs the Loan Manager agent to call `search_clips` to retrieve match video clips for loanees (`[C:clip_id @ mm:ss]`).
- `config/roles.yaml` (v1, `2026-11-16`) omitted `search_clips` from `loan_manager.tools`, creating a runtime permission failure where the prompt asks for a tool the orchestrator denies.

### 1.2 Engineering & Legal Decision
**Decision: GRANT `search_clips` to `loan_manager`, strictly scoped to rights-cleared / licensed host-club or parent-club-entitled footage.**

**Why:**
1. **Product fidelity ("Video is the spine"):** A Loan Manager tracking development plans (`development_vs_plan.v1`) and recall recommendations (`recall_recommendation.v1`) cannot meet TACTICA's 100% evidence-citation standard (`[C:clip_id @ mm:ss]`) from minutes/box scores alone.
2. **Legal & multi-tenant boundaries (`docs/12-security-legal-compliance.md` §7 & `docs/08-data-model-and-api-spec.md`):**
   - Cross-tenant footage sharing is prohibited by default: if Host Club B happens to also be a TACTICA customer, Parent Club A's `loan_manager` **must never** automatically gain access to Host Club B's private camera footage.
   - However, Parent Club A legitimately obtains loanee match clips via **(a)** its own licensed scouting/broadcast feed rider (`licensed_feed`), **(b)** open research/benchmark datasets (`open_dataset`), **(c)** its own camera footage from pre-season/U21/cup appearances (`club_camera`), or **(d)** an explicit bilateral host-club loan data/video sharing agreement (`host_club_loan_share`) recorded in `rights_attestations` and linked to an active `loans` record.

### 1.3 Enforced Runtime Contract for `loan_manager.search_clips`
Every `search_clips` call originating from `agent_id = "loan_manager"` MUST pass all 4 server-side filters before querying `clips`:

1. **Tenant & Bilateral Grant Gate:** `clips.match_id -> matches.org_id = current_org_id` **OR** an active, non-expired bilateral `loan_clip_grants` / `rights_attestations` entitlement linking `loanee_player_id` + `host_club_id` + `parent_org_id`.
2. **Allowed `rights_attestations.source_type`:** ONLY `licensed_feed`, `open_dataset`, `club_camera`, or `host_club_loan_share`.
3. **Hard Denies:** `broadcast_scraped`, `pirated_stream`, `youtube_demo` (YouTube mode forbids frame/clip extraction per `15-youtube-and-sample-footage.md` §8), and unshared foreign-tenant `club_camera` clips.
4. **Watermarking & Graceful Empty Degradation:** Playback URLs expire in 900s (`15 min`) and carry per-org/per-user watermarks. If zero licensed clips exist for the loanee, `search_clips` returns `{data: [], confidence: 1.0, provenance: "no_licensed_clips_for_loanee", as_of: "<utc>"}` — never an error — and `loan_manager` is required to record `"No rights-cleared match video available for loanee"` under `data_gaps`.

### 1.4 Synchronization Status Across Both Files
| File | Status | Notes |
|---|---|---|
| `config/roles.yaml` | **Updated** | Added `search_clips` to `loan_manager.tools`, added `loan_manager.tool_scopes.search_clips`, added the licensed-host-club guardrail, and aligned model pins per `16` §10 errata (`gemini-3.8-flash` / `groq/openai/gpt-oss-120b`). |
| `agents-complete-19-roles.md` | **Preserved + Commented** | `agents-complete-19-roles.md` already instructs `loan_manager` to call `search_clips`, so both files now agree on the tool list. Because the 55.8 KB file exceeds the Drive connector's 20 KB read limit (truncating roles 4–18 in the middle), `agents-complete-19-roles.md` was **not** blindly overwritten via `update_file_content`. Instead, a Drive comment was added referencing this contract, and the recommended addendum line for section `## 19. Loan Manager` is provided in §6 below. |

---

## 2. Full 23-Tool Permissions & Audit Matrix

Every tool returns the canonical envelope:
```json
{
  "data": {},
  "confidence": 0.92,
  "provenance": "events + metrics (model_version=ev-0.4.2)",
  "as_of": "2026-11-28T12:00:00Z"
}
```
And every invocation writes a trace row to `agent_tool_calls(run_id, tool, input, output, latency_ms, ok, created_at)` plus an `api_cost_ledger` entry when paid external APIs are called.

| # | Tool ID | Tier | Min Autonomy | User Scopes / Feature Flags | Allowed Agents (Exact `roles.yaml` Parity) | Row Cap / Limits |
|---|---|---|---|---|---|---|
| 1 | `get_match_summary` | `read_core` | L0 | None | `head_coach`, `assistant_manager`, `performance_analyst`, `data_analyst` | 1 match / call |
| 2 | `get_events` | `read_core` | L0 | None | `head_coach`, `first_team_coach_attack`, `first_team_coach_defence`, `goalkeeping_coach`, `set_piece_coach`, `performance_analyst` | Max 200 rows; `<0.70` unconfirmed blocked from citations |
| 3 | `get_team_metrics` | `read_core` | L0 | None | `head_coach`, `first_team_coach_attack`, `first_team_coach_defence`, `performance_analyst`, `data_analyst` | Max 100 metrics; disabled if `tracking_data=false` for tracking metrics |
| 4 | `get_player_metrics` | `read_core` | L0 | None (+ FIFA `<16` guard in recruitment) | `head_coach`, `assistant_manager`, `goalkeeping_coach`, `set_piece_coach`, `head_of_sports_science`, `fitness_coach`, `sports_scientist`, `sports_nutritionist`, `performance_analyst`, `data_analyst`, `chief_scout`, `scout`, `loan_manager` | Max 100 metrics |
| 5 | `get_player_profile` | `read_core` | L0 | None (+ FIFA Art. 19 guard) | `chief_scout`, `scout`, `loan_manager` | Max 25 profiles |
| 6 | `search_clips` | `read_media` | L0 | Valid `rights_attestations`; `loan_manager` restricted | `head_coach`, `first_team_coach_attack`, `first_team_coach_defence`, `goalkeeping_coach`, `set_piece_coach`, `performance_analyst`, `scout`, `loan_manager` | Max 20 clips; 900s signed URL TTL; watermarked |
| 7 | `get_formation_phases` | `read_core` | L0 | Disabled if `tracking_data=false` | `head_coach`, `first_team_coach_attack`, `first_team_coach_defence`, `performance_analyst` | Max 50 phases |
| 8 | `get_set_pieces` | `read_core` | L0 | None | `goalkeeping_coach`, `set_piece_coach`, `performance_analyst` | Max 100 routines |
| 9 | `compare_teams` | `read_core` | L0 | None | `head_coach`, `performance_analyst` | 2 teams |
| 10 | `compare_players` | `read_core` | L0 | `PHASE_8_RECRUITMENT` | `data_analyst`, `chief_scout` | Max 10 players |
| 11 | `find_similar_players` | `read_core` | L0 | `PHASE_8_RECRUITMENT` (+ FIFA `<16` guard) | `data_analyst`, `chief_scout`, `scout` | Max 25 candidates |
| 12 | `get_transfer_value` | `read_core` | L0 | `PHASE_8_RECRUITMENT` | `data_analyst`, `chief_scout`, `scout` | Max 25 players; must emit `source` + `as_of` |
| 13 | `get_load_data` | `read_performance` | L0 | Clinical fields stripped without `medical:read` | `head_coach`, `assistant_manager`, `head_of_sports_science`, `fitness_coach`, `club_doctor`, `physiotherapist`, `sports_scientist`, `sports_nutritionist`, `soft_tissue_therapist`, `loan_manager` | Max 200 records |
| 14 | `get_injury_history` | `read_special_category_medical` | L0 | `medical:read` + `FEATURE_MEDICAL=true` + signed medical DPA | `head_of_sports_science`, `club_doctor`, `physiotherapist` | Max 100 records; separate KMS key + immutable `audit_logs` |
| 15 | `get_fixtures` | `read_core` | L0 | None | `head_coach`, `assistant_manager`, `head_of_sports_science`, `fitness_coach`, `sports_nutritionist`, `soft_tissue_therapist`, `player_liaison`, `loan_manager` | Max 50 fixtures |
| 16 | `web_search` | `read_external` | L0 | Blocked domains: betting, piracy | `player_liaison`, `chief_scout`, `scout` | Max 5 results; 24h Redis cache; `[S:url]` mandatory |
| 17 | `get_weather` | `read_external` | L0 | `PHASE_7_EXTERNAL_APIS` | `[]` in MVP (planned Phase 7: `fitness_coach`, `set_piece_coach`) | 1h Redis cache |
| 18 | `render_pitch_diagram` | `render_artifact` | L1 | None | `head_coach`, `assistant_manager`, `first_team_coach_attack`, `first_team_coach_defence`, `goalkeeping_coach`, `set_piece_coach` | Max 10 diagrams / run |
| 19 | `render_chart` | `render_artifact` | L1 | None | `performance_analyst`, `data_analyst` | Max 10 charts / run |
| 20 | `save_report_section` | `write_draft` | L0 | Runs `citation_validator` post-hook | **All 19 agents** | Always saves `status='draft'`; never auto-publishes |
| 21 | `flag_for_human` | `escalation` | L0 | Universal safety escalation fallback | Explicitly listed on 12 agents (`head_coach`, `assistant_manager`, `head_of_sports_science`, `fitness_coach`, `club_doctor`, `physiotherapist`, `sports_scientist`, `sports_nutritionist`, `soft_tissue_therapist`, `player_liaison`, `chief_scout`, `loan_manager`); orchestrator allows safety escalation from all 19 | Max 5 escalations / run |
| 22 | `render_video` | `delivery_orchestrator_only` | L2 | `reports:export` + `PHASE_6_VIDEO_REEL` | `[]` (invoked **only** by `services/delivery` post-approval) | Watermarked; blocks `youtube_demo` |
| 23 | `text_to_speech` | `delivery_orchestrator_only` | L2 | `reports:export` | `[]` (invoked **only** by `services/delivery` post-approval) | SHA-256 cached in R2; ElevenLabs primary / Gemini TTS fallback |

---

## 3. All Cross-Document Mismatches Audited & Resolved

| # | Discrepancy Observed Across Specs | Resolution in Canonical Contract |
|---|---|---|
| 1 | `loan_manager` prompted to call `search_clips` (`agents-complete-19-roles.md`) vs omitted in `roles.yaml` | **Granted** `search_clips` in `roles.yaml` + `tools.yaml` with `licensed_host_club_or_feed_only` rights gate. |
| 2 | `05-agent-workforce.md` §2 example includes `web_search` on `performance_analyst`, while `roles.yaml` omits it | **Kept disabled in MVP** (`performance_analyst` remains 100% match-evidence-only to minimize cost & off-pitch noise; toggleable later via `MVP_ENABLE_PA_WEB_SEARCH`). |
| 3 | `05-agent-workforce.md` §4.3 / `agents.md` §7 mentions comparing candidates to squad for `scout`, while `compare_players` is only on `chief_scout` & `data_analyst` in `roles.yaml` | **Confirmed:** `scout` evaluates single players via `find_similar_players` + `get_player_metrics`; `chief_scout` & `data_analyst` run multi-player `compare_players` rankings. |
| 4 | `05-agent-workforce.md` §5 lists `render_video`, `text_to_speech`, `get_weather` in the shared registry, while `roles.yaml` omits them from agent lists | **Clarified:** `render_video` & `text_to_speech` are **post-approval delivery worker tools** (`services/delivery`), never LLM agent tools; `get_weather` is deferred to Phase 7 (`Step 7`). |
| 5 | `roles.yaml` v1 pinned `gemini-2.5-pro` and `groq/llama-3.3-70b-versatile` (Enterprise-only on Groq per `16` §10) | **Updated** `roles.yaml` defaults to `gemini-3.8-flash` primary and `groq/openai/gpt-oss-120b` self-serve fallback (`16-step-by-step-build-guide.md` §0.1 & §10). |

---

## 4. Runtime Enforcement Gate (Default-Deny Middleware)

Every tool execution inside `services/agents/tool_gateway.py` MUST validate in this exact order before touching Postgres, R2, or external APIs:

```python
def authorize_tool_call(ctx: RunContext, agent_id: str, tool_id: str, args: dict) -> None:
    role_cfg = ROLES_REGISTRY[agent_id]
    tool_cfg = TOOLS_CONTRACT[tool_id]

    # 1. Dual-allowlist check (roles.yaml ∩ tools.yaml)
    if tool_id not in role_cfg.tools or agent_id not in tool_cfg.allowed_agents:
        raise ToolPermissionError(f"{agent_id} is not authorized to call {tool_id}")

    # 2. Feature flags & user RBAC scopes
    if "FEATURE_MEDICAL=true" in tool_cfg.feature_flags and not ctx.feature_medical:
        raise FeatureDisabledError("Medical module disabled for org")
    for req_scope in tool_cfg.required_user_scopes:
        if req_scope not in ctx.user_scopes:
            raise ScopeDeniedError(f"Missing required scope: {req_scope}")

    # 3. Medical external-LLM guard
    if tool_cfg.tier == "read_special_category_medical" and not ctx.org_has_signed_medical_dpa:
        raise ComplianceError("Cannot route special-category medical data without signed DPA")

    # 4. Clip & media rights gate
    if tool_id == "search_clips":
        enforce_rights_attestation(ctx.org_id, agent_id, args, role_cfg.tool_scopes.get("search_clips"))
```

---

## 5. Non-Negotiable Safety & Compliance Guardrails

1. **Medical Isolation (`L0` Hard Floor):** `club_doctor` (`L0`), `head_of_sports_science` (`L0`), and `physiotherapist` (`L1`, clinician-signed) are blocked by default (`FEATURE_MEDICAL=false`). No agent may diagnose, prescribe, or clear a player.
2. **FIFA Art. 19 Minor Protection:** `get_player_profile`, `get_player_metrics`, and `find_similar_players` in recruitment contexts MUST check `player.dob`. If age < 16 without verified `guardian_consent` + `safeguarding_policy`, reject and log; if age 16–17, attach mandatory Art. 19 compliance warning.
3. **YouTube Demo Isolation:** Any match with `rights_attestation.source_type == "youtube_demo"` blocks `search_clips`, `render_video`, and tracking-derived metrics (`get_formation_phases`, coordinate `xG`, `PPDA`).
4. **No Auto-Publish:** `save_report_section` writes exclusively with `status = 'draft'` and runs `citation_validator` + numeric grounding checks synchronously; human approval is required for publication.

---

## 6. Recommended Addendum Snippet for `prompts/agents-complete-19-roles.md` (§19 Loan Manager)

When syncing the local master copy of `prompts/agents-complete-19-roles.md`, include the following explicit scoping rule inside `## 19. Loan Manager (loan_manager)`:

```text
CLIP ACCESS GUARDRAIL
- Call search_clips ONLY for match footage covered by an active rights_attestation of type
  `licensed_feed`, `open_dataset`, `club_camera`, or explicit bilateral `host_club_loan_share`
  for this org_id. Never attempt cross-tenant queries or YouTube frame extraction. If
  search_clips returns empty (`no_licensed_clips_for_loanee`), log the gap under `data_gaps`
  and base the review strictly on verified metrics and load records.
```
