# 10a — Agreed MVP Schedule & Milestone Reconciliation

> **Status:** Authoritative Release Schedule (Reconciles `01-vision-scope-personas.md`, `10-build-roadmap.md`, `16-step-by-step-build-guide.md`, and Master Doc §1.4 & §9.2)  
> **Updated:** 2026-11-28  
> **Supersedes conflicting timeline dates in:** `01` §5 (`4 agents`), `10` Phases 4–6 (`Weeks 11–17`), and unanchored solo-founder estimates.

---

## 1. Why the Documentation Pack Contained Divergent Timelines

An audit of the TACTICA specification suite identified three overlapping schedule claims that create ambiguity if handed directly to an engineering team or AI coding agent:

| Source Document | Stated MVP Timeline | Stated MVP Agent Count | Critical Structural Bottleneck |
|---|---|---|---|
| `01-vision-scope-personas.md` §5 | Weeks 1–10 (*"One match, one report"*) | 4 agents (`performance_analyst`, `head_coach`, `set_piece_coach`, `data_analyst`) | Assumes full 14-stage CV, events, analytics, and delivery all finish inside 10 weeks without parallelization. |
| Master Doc Part I (§1.4) | Weeks 1–10 (*"One Match, One Report"*) | 6 agents (+ `goalkeeping_coach`, `fitness_coach`) | Matches `config/roles.yaml` `mvp_core: true`, but leaves `10-build-roadmap.md` unmodified. |
| `10-build-roadmap.md` & `16-step-by-step-build-guide.md` | Weeks 1–10 = Infra + CV + Raw Events only; Weeks 11–17 = Analytics + Agents + Delivery | 6 agents (Week 15), PDF/Voice (Week 17) | Builds serially bottom-up: coaches cannot open an end-to-end cited report until Week 15–17; conflicts with `01` §0 Guiding Rule 1 (*"Vertical slices... each phase must produce something a coach can open"*). |
| `10-build-roadmap.md` §9 (Solo-Founder Note) | 16 weeks to paid pilot | 3 agents (bought tracking, PDF only) | Contradicts Master Doc §9.2 Fast Path unless explicitly split by headcount. |

### The Architectural Resolution (Master Doc §9.2 Inverted Dependency Graph)
Because **TACTICA's analytics, 6-agent LangGraph orchestration, citation validator, and PDF/voice delivery layers operate exclusively on canonical JSON schemas (`events.v1`, `clips.v1`, `metrics.v1`, `report.v1`)**, they do **NOT** depend on finishing the 14-stage GPU CV pipeline first.

By feeding deterministic open/sample event datasets (**Metrica Sports Sample Data** + **StatsBomb Open Data**) and compliant **YouTube Demo Mode** metadata into the intelligence and delivery layers during Weeks 1–6 while Computer Vision matures on GPU in parallel, TACTICA ships a real, runnable **"One Match, One Report"** product by **Week 6** and full **Club Fixed-Camera Support** by **Week 10**.

---

## 2. Agreed Canonical MVP Schedule (Weeks 1–10)

### Staffing & Execution Modes
- **Primary Track (Founding Pod — 3 FTE + 0.2 Advisor):** Full-Stack/Backend Lead, ML/CV Lead, Product/Frontend Lead, Football Domain Advisor (weekly review). Achieves **M1 at Week 6** and **M2 at Week 10**.
- **Solo-Founder / AI-Accelerated Track:** Uses `evals/pilot_match_pack` + Open Data + YouTube Demo Mode to hit **M1 at Week 6**; for club video in Weeks 7–12, either runs the AI-accelerated Modal CV pipeline on fixed wide cameras first or integrates a BYO tracking feed (`Signality` / `SkillCorner`) before training custom broadcast CV weights.

### Milestone Plan (Weeks 1–10)

| Weeks | Parallel Workstreams (Track A: Platform/AI · Track B: CV/Media) | Exit Deliverable & Hard Gate |
|---|---|---|
| **Weeks 1–2**<br>*Foundations & Canonical Pilot* | **Track A:** Monorepo (`apps/web`, `apps/api`, `services/*`), CI (`ruff`, `tsc`, `gitleaks`), `scripts/check_env.py` passing Tier-0 keys. Supabase Postgres 16 (`eu-central-1`) with `CREATE EXTENSION IF NOT EXISTS citext, vector`, `001_core_schema.sql`, `002_complete_19_roles_tables.sql`, `003_rls.sql` (`NULLIF` blank-session guard), Cloudflare R2 presigned upload, `rights_attestations` gate, Upstash Redis + Arq.<br>**Track B:** `evals/pilot_match_pack` deterministic Metrica/StatsBomb fixture ingestion + R2 media proxy bucket rules. | • Cross-tenant RLS test suite proves Org A cannot read Org B.<br>• 200 MB match upload & playback works.<br>• `python3 evals/pilot_match_pack/run_pilot_validation.py` passes 100%. |
| **Weeks 3–4**<br>*Ingest, Analytics v1 & CV Calibration* | **Track A:** FFmpeg 720p/25fps proxy + full-match hover-sprite sheets (without `-frames:v 1` truncation), Groq `whisper-large-v3-turbo` commentary STT + SSE progress stream. Deterministic Analytics Engine (`xG` LightGBM, `xT`, `PPDA`, `field_tilt`, progressive passes, player metrics) + YouTube Demo Mode (`source_type=youtube_demo`, `0.62` cap).<br>**Track B (Modal GPU):** Stage 1–5 (`TransNetV2`/PySceneDetect shot classifier + `TVCalib` pitch homography + manual 4-point calibration fallback UI). | • 90-min 1080p transcode + STT completes in `< 8 min` CPU.<br>• Analytics validated on 10 overlapping StatsBomb matches (`xG Brier <= 0.08`, correlation `r >= 0.90`).<br>• Wide-shot classification `F1 >= 0.85`; pitch RMSE `< 1.5 m`. |
| **Weeks 5–6**<br>**MILESTONE M1**<br>*Open & Demo Alpha* | **Track A:** LangGraph `matchday_graph` wiring the **6 MVP Core Agents** (`performance_analyst`, `data_analyst`, `set_piece_coach`, `goalkeeping_coach`, `fitness_coach` with `FEATURE_MEDICAL=false`, `head_coach`) via `config/roles.yaml` + `config/tools.yaml`. Citation validator (`[E:]`/`[M:]`/`[C:]`/`[S:]`), numeric grounding check, `<0.70` block & `0.70–0.90` hedging gates, coach approval UI, Playwright PDF export, ElevenLabs `eleven_v4_turbo` (`gemini-3.8-flash-lite-tts` fallback) R2-cached voice brief.<br>**Track B (Modal GPU):** Stage 6–10 (YOLO11-x player + high-res ball detection, ByteTrack/BoT-SORT tracking). | **M1 EXIT GATE (Week 6):**<br>• Real coach opens a live web report, clicks `[C:clip_id @ mm:ss]` citations, downloads branded PDF + 3-min voice brief on Open Data / YouTube Demo Mode.<br>• **100%** factual sentence citation coverage; **0** fabricated numbers; `< $0.60` LLM cost/match.<br>• Player `mAP@0.5 >= 0.93`, ball recall `>= 0.80`. |
| **Weeks 7–8**<br>*Identity, Eventing v1 & QA Console* | **Track A:** Analyst QA Console (timeline, confidence filter `<0.70` & `0.70–0.90`, event relabel/reassign, <2-min player identity assignment UI, correction audit log) + Remotion/FFmpeg clip playlist export with per-tenant watermarks & 15-min signed URLs.<br>**Track B (Modal GPU):** Stage 11–14 (Kit clustering, Jersey OCR, lineup prior, 8 MVP event types: `pass`, `shot`, `tackle`, `interception`, `clearance`, `duel`, `corner`, `free_kick`) + 20-match annotated benchmark (`make eval-events`). | • Tracking `IDF1 >= 0.70`, team accuracy `>= 0.95`, on-ball identity `>= 0.90`.<br>• Event F1: `Pass >= 0.78`, `Shot >= 0.85`, `Tackle >= 0.65`.<br>• Non-engineer fixes identity & low-conf events in `< 2 min`/match. |
| **Weeks 9–10**<br>**MILESTONE M2**<br>*Club Fixed-Camera MVP* | **Both Tracks:** End-to-end integration of club-owned fixed-camera footage (`Veo` / `Pixellot` / `Spiideo` MP4/MKV `<= 4 GB`) -> 14-stage Modal CV -> Events v1 -> Analytics v1 -> 6 MVP Agents -> QA Console -> Coach Approval -> PDF + Clips + Voice Brief. Red-team CI suite (`FEATURE_MEDICAL=false` refusal, FIFA Art. 19 minor gate, prompt injection, cross-tenant isolation). | **M2 EXIT GATE (Week 10 — "One Match, One Report" Complete):**<br>• 3 club fixed-camera matches processed end-to-end (`upload -> ready < 30 min p95`, unit cost `<= $2.00/match`).<br>• **3 design-partner coaches/analysts** score utility `>= 4.0 / 5.0` and `< 25%` human edit rate.<br>• **0** P0 security/rights/medical-leak violations. |

---

## 3. Authoritative Post-MVP Schedule (Weeks 11–36)

Everything excluded from Weeks 1–10 is explicitly assigned below so nothing drifts into MVP scope creep:

| Release | Weeks | Scope & Agents Activated | Hard Prerequisite Gate |
|---|---|---|---|
| **V1.0 — "A Season"** | **11–14** | Multi-tenant orgs, invites, Stripe billing, usage caps; rolling season tables & opponent profiles; `pgvector` 64-dim player style similarity; Training Drill Designer; TwelveLabs semantic search; expand to **12 non-medical agents** (`+ assistant_manager`, `first_team_coach_attack`, `first_team_coach_defence`, `sports_scientist` [non-medical load], `player_liaison`, `soft_tissue_therapist`). | M2 passed + cross-tenant billing & GDPR export/delete tests green. |
| **V1.5 — "Recruitment & Reels"** | **15–20** | Full Recruitment Hub (`chief_scout`, `scout`, `loan_manager` with rights-scoped `search_clips` restricted to `licensed_feed`/`open_dataset`/`club_camera`/`host_club_loan_share`), shortlists, league-adjusted Z-scores, Remotion MP4 telestrated tactical reels, API keys/webhooks, 6-language output (`EN, ES, FR, PT, DE, AR`). | FIFA Art. 19 U16/minor consent gate verified; source/date provenance mandatory on valuations; 20-player shortlist `< 45 min`. |
| **V2.0 — "Club OS + Gated Medical"** | **21–28** | `sports_nutritionist` (USDA FoodData Central + Edamam + WADA check), Catapult/STATSports/CSV GPS adapters, and **Clinical Suite (`club_doctor`, `head_of_sports_science`, `physiotherapist`)** with `FEATURE_MEDICAL=true`, ACWR/injury/RTP boards. | **Mandatory Clinical Gate:** Signed GDPR Art. 9 DPIA + LLM/Cloud BAA/DPA + `ENCRYPTION_KEY_MEDICAL` field encryption + pen test + named Responsible Clinician sign-off. |
| **V3.0 — "Scale & Live"** | **29–36** | 1,000 matches/day Modal + Fly.io autoscaling, ClickHouse/DuckDB season OLAP, 30-second latency RTMP live match loop, EU+UK data residency, SOC 2 Type II readiness, mobile PWA offline clips. | Load test at 1k matches/day `< $1.50/match`; SOC 2 control audit. |

---

## 4. Cross-Document Reconciliation Matrix

Use these canonical rules whenever an older v1.0 file differs from this schedule:
1. **`01-vision-scope-personas.md` §5 ("4 agents"):** Updated to **6 MVP core agents** matching `config/roles.yaml` (`mvp_core: true`) and Master Doc §1.4 (`+ goalkeeping_coach`, `+ fitness_coach` in non-medical `FEATURE_MEDICAL=false` workload mode).
2. **`10-build-roadmap.md` Phases 4–6 (`Weeks 11–17`):** Parallelized forward into **Weeks 3–6** (Open Data + Demo Alpha M1) and **Weeks 7–10** (Fixed-Camera MVP M2) so coaches receive usable reports in Week 6 and full CV-backed reports in Week 10.
3. **`10-build-roadmap.md` Phase 7 (`Weeks 18–20` Billing/Multi-tenant):** Brought forward to **Weeks 11–14 (V1.0)** so paid design-partner pilots can convert immediately after M2.
4. **Medical Agents (`club_doctor`, `head_of_sports_science`, `physiotherapist`):** Never enabled during MVP or V1. Schema (`002_complete_19_roles_tables.sql`) exists from Week 2 for forward compatibility, while `FEATURE_MEDICAL=false` blocks all medical tool execution and medical LLM egress until **Week 21–28 V2.0** legal/clinical sign-off.
