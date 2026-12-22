# 19: TACTICA Next-Generation Football Intelligence OS Vision & Architecture Update

> **Updated:** 2026-12-12  
> **Author:** Thaddeus Tagoe (TTECHNOLOGIES)  
> **Status:** Active Authoritative Product Addendum (supersedes pricing sections in docs 17 and 18)

---

## 1. Mission: The World's Open Football Intelligence OS (100% Free, Zero Pricing)

TACTICA is completely free and open-source (Apache-2.0). All pricing tiers, subscriptions, and paywall pages are permanently removed from the product. Every grassroots academy, semi-pro staff, analyst, player, and club gets full access to the OS using their own rights-attested footage, records, and API keys.

---

## 2. Core Capabilities Added in v3.0

1. **Watch, Upload & Train on Your Own Club Data (`/matches/new` + `/api/analyze`):**
   - Upload club-owned match videos/clips, event CSV/JSON logs, PDF/text scouting dossiers, or tactical screenshots.
   - AI multimodal + deterministic analysis spots details easy to miss live: weak-foot pressing traps, half-space rest-defense exposure, goalkeeper shot-stopping blind spots, transition recovery lag, and individual player strengths & weaknesses.
   - Generates tailored opponent-defeat gameplans and targeted training drills grounded in cited evidence.

2. **19 Unique Interactive AI Agent Workspaces (`/agents/[roleId]` + `/api/agents/chat`):**
   - Clicking any of the 19 backroom staff members opens a dedicated full-screen workspace unique to that role.
   - Each room carries role-specific telemetry, mission checklist, contracted tools (`config/roles.yaml ∩ config/tools.yaml`), live AI coaching chat, and optional ElevenLabs voice brief playback.
   - Medical roles (`club_doctor`, `head_of_sports_science`, `physiotherapist`) remain strictly fail-closed (`FEATURE_MEDICAL=false`) until clinical sign-off while still transparently displaying their governance boundaries.

3. **Persistent Floating Live AI Side Copilot (`TacticaCopilot`):**
   - Available on every screen via the side dock icon.
   - Explains any football metric (`xG`, `xT`, `VAEP`, `PPDA`, `Field Tilt`), navigates users to the right agent room, and answers live tactical questions on the spot.

4. **Championship Visual Identity (Red, Gold, Green, Black, White):**
   - High-contrast championship sports-broadcast aesthetic combining Deep Pitch Black (`#07090C`), Championship Red (`#CE1126`), Victory Gold (`#FCD116`), Turf Green (`#006B3F` / `#16A34A`), and Pure Matchday White (`#FFFFFF`).
   - Animated custom TACTICA crest (`apps/web/public/brand/crest.png`), interactive 3D `105x68m` tactical pitch hero, and zero em-dashes across all copy and docs.
