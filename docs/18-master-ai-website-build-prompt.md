# 18 — Master AI Website Build Prompt (8-Tool Connected Stack)

> **Target Stack:** Vercel · Supabase · Google Drive · GitHub · Playwright · Figma · Linear · WordPress  
> **Companion Specs:** `docs/17-master-ai-build-prompt.md`, `docs/09-frontend-ux.md` (Drive), `docs/10a-agreed-mvp-schedule.md`, `config/roles.yaml`, `config/tools.yaml`, `evals/pilot_match_pack/`  
> **Updated:** 2026-11-28

---

## 1. Verified Live Connector & Workspace IDs (Nov 2026)

| Platform | Verified Resource / ID | Important Rules & Constraints |
|---|---|---|
| **GitHub** | Repo `ThaddeusHackz/TACTICA-THE-FOOTBALL-AI` (`main` + branch `arena/65ed2501-tactica-the-football-ai`) | Next.js 15 app lives in `apps/web/`; FastAPI API in `apps/api/`; contracts in `config/` & `packages/contracts/`. |
| **Vercel** | Team `thaddeus' projects` · ID `team_dJSPtn81kb5vM3pWc48l3lDR` · Slug `thaddeus-projects-a9af06f5` (Hobby) | Create project `tactica-web` with Root Directory `apps/web`, framework `nextjs`, bound to GitHub repo `ThaddeusHackz/TACTICA-THE-FOOTBALL-AI`. Keep client secrets server-side; set `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` only for public client keys. |
| **Supabase** | Org `ThaddeusHackz's Org` · ID/Slug `seivpdfdhbqqoedxygqm` (Existing project: `anticodex` in `us-east-1`) | Provision `tactica-prod` strictly in **`eu-central-1` (Frankfurt)**. Run `CREATE EXTENSION IF NOT EXISTS citext;` & `vector;` before `001_core_schema.sql`, `002_complete_19_roles_tables.sql`, and `003_rls.sql` (`FORCE ROW LEVEL SECURITY` + `NULLIF(current_setting('app.current_org_id', true), '')`). |
| **Google Drive** | Vault Folder `1bqkq2NO_qO1SY1Mni1FVaucWK5v5Lest` · Master Doc `1g385FVrl-hDQcl9fkgIbasqFtKXcoXn-OzL2b_Ouuyg` · Pilot Pack `1e0oLWCeHNkHOfm9pO7dMcfjkfiuuDi2y` | Sync spec reads (`01`–`18`, `roles.yaml`, `tools.yaml`, `agents-complete-19-roles.md`) from this folder and attach generated sample PDF/report links or QA audit summaries where configured. |
| **Figma** | Team library `bgyG71O1REWzGJSMCpIC2y` (`Thaddeus Tagoe's team library`, user `Thadd` `1583555383647693502`) | `get_team_projects` lacks `projects:read` scope; use `get_file` / `get_file_nodes` / `get_images` / `get_team_styles` with an explicit `file_key` (or re-authorize `projects:read` scope when adding TACTICA design frames). Derive tactical UI tokens from `09-frontend-ux.md` and brand tokens from TTECHNOLOGIES WordPress. |
| **Playwright** | Headless Chromium (`apps/web/e2e/` + `services/delivery/pdf/`) | Dual role: (1) E2E test suite verifying Auth, RLS isolation, Pilot Match interactive views, `[E:]/[M:]/[C:]` evidence drawers, keyboard timeline (`Space`, `J/K/L`, `E`), WCAG contrast, and Arabic RTL; (2) PDF report renderer (`< 30 s`, `105×68m` SVG pitch maps, clip stills + QR links). |
| **Linear** | Team `ThaddeusTechz` · Key `THA` · ID `baf84da1-7593-400a-adf5-d1a0cb21ba34` | Create project `TACTICA — The Football AI` with milestones `M1 — Open & Demo Alpha (Week 6)` and `M2 — Club Fixed-Camera MVP (Week 10)`, plus website sprint issues linked to GitHub PRs. |
| **WordPress** | Site `ttechnologyorg.wordpress.com` · Products Page ID `9` (lists `05 · TACTICA — The Football AI`) · Sibling template `/products/anticodex/` (Page ID `33`) | Create/publish child page `/products/tactica/` (`parent: 9`) using the `#141416` / `#F5F1E8` / `#C8963E` / `Playfair Display` editorial system and update Page `9` (`05`) link to point to the live Vercel production URL + `/products/tactica/`. |

---

## 2. Verbatim Master Prompt for AI: Build the TACTICA AI Website & Connected Stack

Copy and paste the entire block below into your AI coding agent or website builder:

```text
You are the Lead Full-Stack Product Engineer & Design Systems Architect building the official TACTICA — The Football AI website and web application (`apps/web`) inside GitHub repository `ThaddeusHackz/TACTICA-THE-FOOTBALL-AI`.

Before creating files, inspect these authoritative workspace artifacts:
- `config/roles.yaml` & `config/tools.yaml` (19 AI backroom agents, 23 default-deny tools, `FEATURE_MEDICAL=false`)
- `docs/05a-tool-permissions-contract.md` (RLS, rights attestation, `loan_manager` clip scoping, FIFA Art. 19 minor gate)
- `docs/10a-agreed-mvp-schedule.md` (Milestone M1 Week 6 Open/Demo Alpha & M2 Week 10 Club Fixed-Camera MVP)
- `evals/pilot_match_pack/` (`coach_reviewed_report.json`, `events_expected.json`, `clips_manifest.json`, `metrics_computed.json`, `run_pilot_validation.py`)
- Google Drive Vault (`1bqkq2NO_qO1SY1Mni1FVaucWK5v5Lest`), especially `09-frontend-ux.md` and `15-youtube-and-sample-footage.md`

===========================================================================
1. DUAL-SURFACE ARCHITECTURE OF THE TACTICA WEBSITE (`apps/web` — Next.js 15)
===========================================================================
Build a unified, production-grade Next.js 15 (App Router, TypeScript strict, Tailwind CSS, shadcn/ui) application deployed on Vercel (`apps/web`) with TWO seamlessly integrated layers:

LAYER A — PUBLIC PRODUCT & INTERACTIVE PILOT SHOWCASE (`/`, `/demo`, `/pricing`, `/architecture`, `/legal`):
- Editorial TTECHNOLOGIES Landing Identity (matching `ttechnologyorg.wordpress.com/products/`):
  * Hero & brand surfaces: `#141416` dark charcoal, `#F5F1E8` warm parchment, `#C8963E` / `#8F6614` gold accents, `Playfair Display` serif headlines + `Inter`/`Geist` UI + `JetBrains Mono` telemetry readouts.
  * Value proposition: "Give every football club the backroom intelligence of a Champions League side — Video in, Cited Tactical Plan out."
  * Explicit trademark/legal banner: Compatible with club-owned footage (`Veo`, `Pixellot`, `Spiideo`) & licensed data; zero FIFA/UEFA/league affiliation claims; zero betting odds/predictions; `FEATURE_MEDICAL=false` until clinician sign-off.
- Live Interactive Pilot Match Explorer (`/demo` — zero login required, seeded from `evals/pilot_match_pack/`):
  * Renders the real **Metrica Sports Sample Game 2 (`Home 3–2 Away`)** pilot pack (`1,941` normalized events, `1.827 vs 1.981 xG`, `4.95 vs 4.76 PPDA`, `56.6%` field tilt, `7` clips, `6` MVP agent sections).
  * Clicking any inline citation badge (`[E:evt_pilot_0189]`, `[M:tm_pilot_home.xg]`, `[C:clp_pilot_001 @ 07:45]`) opens the **Evidence Drawer** showing raw event JSON, 105×68m pitch coordinates, metric provenance, confidence badge (`>=0.90` green, `0.70–0.90` amber hedged, `<0.70` blocked from reports), and clip window preview.
  * Pricing tiers (`/pricing`): Free Open/Demo Mode · Pro `$99/mo` · Club OS `$499/mo` · Enterprise Custom.

LAYER B — AUTHENTICATED CLUB INTELLIGENCE WORKSPACE (`/matches`, `/qa`, `/squad`, `/video`, `/settings`):
- Tactical Workspace Dark Tokens (strictly per `09-frontend-ux.md`):
  * Background `#0B0F14`, Surface `#131A22`, Border `#22303C`, Text `#E8EEF4` / `#8FA3B5`, Pitch `#1F7A3D`, Primary `#22C55E`, Selection `#3B82F6`, Warning `#F59E0B`, Danger `#EF4444`.
  * Colour-blind safe team markers (always pair kit colour with geometric shape: circle vs square).
- Core MVP Screens (`09-frontend-ux.md`):
  1. `/matches` & `/matches/new`: Mandatory `rights_attestation` gate before issuing presigned Cloudflare R2 PUT URL (`club_camera | user_owned | licensed_feed | open_dataset | youtube_demo`). Never start upload without stored attestation.
  2. `/matches/[id]/processing`: Real SSE progress tracker (Upload -> 720p Proxy + Full Sprites -> Groq Whisper STT -> Scoreboard OCR -> Modal 14-Stage CV -> Analytics -> 6 Agents). Real counts/ETAs only, actionable warnings, never fake spinners.
  3. `/matches/[id]/overview`: Executive Summary + `xG`/`Possession`/`PPDA` KPI strip + "3 Decisions That Changed the Match" + Head Coach 2–3 Lineup Options with trade-offs + `[Approve] [Edit] [Reject]` human sign-off bar + `[PDF] [Voice] [Share]` export actions + EU AI Act provenance stamp (`AI-generated · human-reviewed`).
  4. `/matches/[id]/timeline` & `/qa`: Synchronized video + horizontal event ribbon + keyboard controls (`Space`, `←/→` ±5s, `J/K/L`, `E` next event), filters (team, type, confidence), `<0.70` unconfirmed QA queue, and <2-min player identity assignment UI.
  5. `/matches/[id]/tactics`: Interactive Konva/SVG `105×68m` pitch canvases (Average Position Map, Pass Network, Pressure Map, xT Surface, Line Height over time, Zone Entries) with PNG/SVG/CSV export + accessible table fallback.
  6. `/matches/[id]/set-pieces` & `/matches/[id]/report`: Set-piece routines, GK shot-stopping zones, and full multi-agent report viewer.
  7. Gate Medical & Recruitment UI by server-returned feature flags & RBAC scopes (`FEATURE_MEDICAL=false` displays read-only non-diagnostic load/availability notices only; hide or lock clinical diagnostic surfaces).

===========================================================================
2. EXACT 8-TOOL STACK INTEGRATION REQUIREMENTS
===========================================================================
1. VERCEL (Team `team_dJSPtn81kb5vM3pWc48l3lDR`, slug `thaddeus-projects-a9af06f5`):
   - Create project `tactica-web` (`framework: nextjs`, `rootDirectory: apps/web`) connected to `ThaddeusHackz/TACTICA-THE-FOOTBALL-AI`.
   - Configure `production` and `preview` env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `API_BASE_URL`, `FEATURE_MEDICAL=false`, `MVP_ENABLE_PA_WEB_SEARCH=false`). Never expose `SUPABASE_SERVICE_ROLE_KEY` or LLM API keys to client bundles.

2. SUPABASE (Org `seivpdfdhbqqoedxygqm` — Target project `tactica-prod` in `eu-central-1`):
   - Provision dedicated project in `eu-central-1` (Frankfurt).
   - Enable `citext` and `vector` extensions BEFORE running `001_core_schema.sql`, `002_complete_19_roles_tables.sql`, and `003_rls.sql`.
   - Wire Supabase Auth SSR (`@supabase/ssr`) with middleware enforcing authenticated org membership and setting `app.current_org_id` per request (`NULLIF(current_setting('app.current_org_id', true), '')` RLS guard).
   - Implement automated cross-tenant isolation test verifying Org A cannot read/mutate Org B and unauthenticated/empty `app.current_org_id` returns 0 rows.

3. GOOGLE DRIVE (Vault `1bqkq2NO_qO1SY1Mni1FVaucWK5v5Lest`):
   - Treat `roles.yaml`, `tools.yaml`, `05a`, `10a`, `17`, `18`, `09-frontend-ux.md`, and `pilot-match-pack/` as living design/contract inputs.
   - Keep `config/roles.yaml` and `config/tools.yaml` synchronized whenever UI-exposed agent tools or MVP flags change.

4. GITHUB (`ThaddeusHackz/TACTICA-THE-FOOTBALL-AI`):
   - Create GitHub Actions workflow `.github/workflows/ci.yml` running on every PR and push:
     * `pnpm --filter web lint && pnpm --filter web typecheck && pnpm --filter web build`
     * `python3 evals/pilot_match_pack/run_pilot_validation.py`
     * `gitleaks detect --source .`
     * Playwright E2E suite against built Next.js server.

5. PLAYWRIGHT (Dual E2E QA + PDF Export):
   - E2E Suite (`apps/web/e2e/`): Test `/` -> `/demo` navigation, Evidence Drawer rendering on `[E:]`/`[M:]`/`[C:]` clicks, confidence badge gating (`evt_pilot_0066` blocked from report, `evt_pilot_1118` hedged), keyboard timeline (`Space`, `J/K/L`, `E`), rights attestation upload guard, Arabic RTL pitch diagram integrity, and WCAG 2.2 AA contrast/axe check.
   - PDF Report Renderer (`services/delivery/pdf/`): Server-side Playwright Chromium worker rendering `coach_reviewed_report` + SVG pitch charts + clip stills + QR links in `< 30 s` with zero clipped SVGs and page numbers.

6. FIGMA (Library `bgyG71O1REWzGJSMCpIC2y` / Design Token Pipeline):
   - Pull design styles/nodes using explicit `file_key` (`get_file`, `get_team_styles`, `get_images`) rather than `get_team_projects` (which requires `projects:read` scope).
   - Export SVG icons/illustrations and generate `apps/web/src/styles/tokens.css` mapping Figma styles + `09-frontend-ux.md` palette + TTECHNOLOGIES editorial tokens (`#141416`, `#F5F1E8`, `#C8963E`).

7. LINEAR (Team `ThaddeusTechz`, key `THA`, ID `baf84da1-7593-400a-adf5-d1a0cb21ba34`):
   - Create Linear project `TACTICA — The Football AI` with milestones `M1 — Open & Demo Alpha (Week 6)` and `M2 — Club Fixed-Camera MVP (Week 10)`.
   - Seed granular frontend/website/infra issues (Auth+RLS, `/demo` Pilot Match Explorer, Rights Upload Gate, SSE Processing Room, Timeline+QA Console, Konva 105×68m Tactics Canvas, Playwright E2E + PDF, Vercel Deploy, WordPress Sync) and link GitHub PRs to Linear issue IDs (`THA-*`).

8. WORDPRESS (`ttechnologyorg.wordpress.com`, Products Page ID `9`, Sibling Template ID `33`):
   - Publish dedicated product showcase page `/products/tactica/` (`parent: 9`, matching `/products/anticodex/` editorial layout `#141416` / `#F5F1E8` / `#C8963E` / `Playfair Display`) highlighting live `/demo`, GitHub repo, 19-agent architecture, and compliance boundaries.
   - Update `Products` page ID `9` entry `05` (`TACTICA — The Football AI`) to link to `/products/tactica/` and the live Vercel production URL once M1 passes Playwright & CI gates.

===========================================================================
3. STRICT QUALITY & VERIFICATION GATES BEFORE DONE
===========================================================================
- `python3 evals/pilot_match_pack/run_pilot_validation.py` exits `0`.
- `pnpm --filter web typecheck && pnpm --filter web build` exits `0` with 0 TypeScript or React hydration errors.
- Playwright E2E test suite passes 100% across desktop (`1440×900`) and mobile pitch-side (`390×844`) viewports, plus PDF export smoke test (`< 30 s`, >1 page, valid PDF header).
- Zero secrets committed (`gitleaks` clean), zero unverified claims, zero `FEATURE_MEDICAL=true` leaks, and zero unlicensed FIFA/UEFA brand claims.
```

---

## 3. Readiness Sign-Off Checklist ("Okay to Proceed")

Before starting the first sprint commit from `ThaddeusHackz/TACTICA-THE-FOOTBALL-AI`:

1. **Specs & Contracts Verified:** `config/roles.yaml`, `config/tools.yaml`, `docs/05a-tool-permissions-contract.md`, `docs/10a-agreed-mvp-schedule.md`, `docs/17-master-ai-build-prompt.md`, and `docs/18-master-ai-website-build-prompt.md` are synced locally, on GitHub branch `arena/65ed2501-tactica-the-football-ai`, and in Google Drive (`1bqkq2NO_qO1SY1Mni1FVaucWK5v5Lest`).
2. **Pilot Harness Verified:** `python3 evals/pilot_match_pack/run_pilot_validation.py` passes **30/30** assertions (`exit 0`).
3. **Pre-Flight Notes on Live Connected Accounts:**
   - **Supabase:** `ThaddeusHackz's Org` (`seivpdfdhbqqoedxygqm`) currently has 1 active project (`anticodex` in `us-east-1`). Confirm hobby-plan active-project slots allow adding `tactica-prod` in `eu-central-1`.
   - **Figma:** Re-authorize `projects:read` OAuth scope if you want folder browsing, or pass the explicit Figma `file_key` directly in the URL when creating TACTICA UI frames (`bgyG71O1REWzGJSMCpIC2y` is accessible today).
   - **Vercel & WordPress:** Create Vercel `tactica-web` under `team_dJSPtn81kb5vM3pWc48l3lDR` when `apps/web` is pushed, and publish `/products/tactica/` on WordPress (`parent: 9`) once the live Vercel preview/production URL is ready.
