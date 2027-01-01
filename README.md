<p align="center"><img src="docs/readme/banner.svg" alt="TACTICA. Football intelligence for coaches and analysts." width="100%"></p>

<p align="center"><a href="https://tactica-football-os.vercel.app"><b>Open the live site</b></a></p>

<p align="center"><a href="https://tactica-football-os.vercel.app/replay"><img src="docs/readme/landing.png" alt="TACTICA replay: the 35:22 Away counter traced on a 3D pitch" width="85%"></a></p>

<img src="apps/web/public/brand/wordmark.jpg" alt="TACTICA" width="100%" />

# TACTICA · Football intelligence for coaches and analysts

**The team with fewer expected goals won 3–2. What did the press have to do with it?**

TACTICA puts match events, a 3D pitch and 19 specialist perspectives in one workspace. Start with the pilot match, follow a claim back to its source, then try the same review with your own records.

[Brand film](apps/web/public/brand/reel.mp4) · [Pilot report](evals/pilot_match_pack/coach_reviewed_report.md) · [Run locally](#local-development) · [Architecture](#repository-map) · [Apache 2.0](LICENSE)

## What works today

| Capability | State |
|:--|:--|
| Home page with the 3D pilot pitch and specialist rooms | Works without any key. |
| Replay of two recorded pilot windows at `/replay` (3D, 2D fallback, reduced motion) | Works without any key. Built from the event record, not footage. |
| Player cards at `/players` and Numbers Desk at `/numbers` | Work without any key. Counted from the event record; off-ball work and minutes played are not in it. |
| 19 specialist rooms with their first question, deliverable and review owner | Rooms open at `/agents/{id}`. Medical rooms stay locked. |
| Ask TACTICA side guide, typed or spoken | Needs a text provider key. Voice input needs `GROQ_API_KEY`. |
| Citation, player-spacing and off-ball claim checks on generated answers | One retry, then the answer is withheld. These checks do not prove an answer is right. |
| File intake | Checks file signature and fingerprint. Does not analyse video. |
| Repeat-pattern notebook | Saved in the browser, or in Postgres when `DATABASE_URL` is set. |
| Automated video analysis, live feeds, private model training | Not built. |

No-key start: `cd apps/web && npm install && npm run dev`, then open the home page.

## The first 23 seconds to study

| Pilot match | Goals | Expected goals |
|:--|--:|--:|
| Home XI | **3** | 1.827 |
| Away XI | 2 | **1.981** |

At **07:45**, Player 7 wins the ball. Eight passes later, at **08:08**, Player 10 scores. The [reviewed report](evals/pilot_match_pack/coach_reviewed_report.md) links all three home goals to pressing recoveries. That makes the press worth studying. It doesn’t tell us how often the same press failed.

**Try the analyst’s check:** find `evt_pilot_0189` and `evt_pilot_0199` in the [event log](evals/pilot_match_pack/events_expected.json). Compare that sequence with a recovery that did not produce a shot. What changed about the first forward pass?

| Open locally | What to try |
|---|---|
| [/demo](http://localhost:3000/demo) | Inspect the pilot match on the pitch. |
| [/players](http://localhost:3000/players) | Test a strength against its counterexample. |
| [/numbers](http://localhost:3000/numbers) | Compare score and shot quality in a chosen window. |
| [/agents](http://localhost:3000/agents) | Ask an attacking coach and a defensive coach about the same move. |
| [/evidence](http://localhost:3000/evidence) | Bring a still or event record and ask what it can establish. |
| [/matches/new](http://localhost:3000/matches/new) | Check and register a source file. |
| [/notebook](http://localhost:3000/notebook) | Record whether a cue repeated. |

> The pilot is a sample, not a live scouting feed. Hosted model and voice services may charge separately.

## Bring your own evidence

- **Review club evidence:** in `/evidence`, select a specialist, attach a JPEG or PNG still or a CSV, JSON, TXT or Markdown record, and add match context. Use only material you have permission to share with the configured provider.
- **Ask a bounded question:** “Which passing lanes are visible in this still? What would you need to see before judging the timing of the press?” A single frame cannot establish movement over time. The evidence form is not a full-match video processor.
- **Check the answer:** compare observations with the original evidence. Treat tactical recommendations as hypotheses, not measured events.

## Specialist rooms

The [role registry](config/roles.yaml) defines 19 roles. The [tool contract](docs/05a-tool-permissions-contract.md) describes how role permissions intersect with [tool permissions](config/tools.yaml).

| Department | Roles |
|---|---|
| Coaching | Head Coach, Assistant Manager, Attacking Coach, Defensive Coach, Goalkeeping Coach, Set Piece Coach |
| Analysis | Performance Analyst, Data Analyst |
| Recruitment | Chief Scout, Scout, Loan Manager |
| Performance and care | Fitness Coach, Sports Scientist, Sports Nutritionist, Soft Tissue Therapist, Player Liaison, Head of Sports Science, Club Doctor, Physiotherapist |

Keep `FEATURE_MEDICAL=false` unless the medical gate requirements are met. A listed role does not imply access to restricted tools.

## Engineering contracts

Computer vision measures, deterministic analytics compute, and language models interpret. These are design requirements, not a guarantee that every generated answer passes validation.

- Trace claims to events `[E:event_id]`, metrics `[M:scope.metric_key]`, clips `[C:clip_id @ mm:ss]` or sources `[S:url]`.
- Route unconfirmed events below 0.70 confidence to analyst review. Qualify claims between 0.70 and 0.90.
- Enforce tenant isolation with PostgreSQL row-level security and organization context. Require upload rights, protect minors and exclude betting advice.

## Repository map

| Path | Responsibility |
|---|---|
| `apps/web` | Next.js interface, pitch, Copilot, specialist rooms and evidence intake |
| `apps/api` | FastAPI gateway, tenant context, events and tool access |
| `services/ingest`, `services/cv` | Media preparation and computer vision workstreams |
| `services/analytics`, `services/agents` | Match metrics, specialist interpretation and validation |
| `services/delivery` | Reports, clips and voice briefings |
| `evals` | Pilot benchmark and red-team checks |

See the [product vision](docs/19-next-gen-football-os-vision.md) for planned capabilities, not deployed feature status. The [design system](docs/20-design-system-white-theme-and-motion.md) covers the white theme, motion and reduced-motion behavior.

## Database (optional)

Set `DATABASE_URL` and apply `db/migrations/004_web_notebook_intake.sql` to keep the notebook and intake records on the server.
Developer MCP servers are described in [docs/21-developer-tooling.md](docs/21-developer-tooling.md).

## Local development

From the repository root, create a local environment file if you do not already have one. Configure the services you need without committing credentials.

```bash
cp -n .env.example .env
python3 scripts/check_env.py
cd apps/web
npm install
npm run dev
```

## Verification

Run from the repository root with the project dependencies installed:

```bash
python3 evals/pilot_match_pack/run_pilot_validation.py
pytest
cd apps/web
npm run typecheck && npm run build
```

The pilot benchmark uses Metrica Sample Game 2. Passing it does not validate live model responses, browser behavior or deployment.

Deployment targets: Vercel for the web app, [Render](render.yaml) for API and services, and [PostgreSQL migrations](db/migrations) for the database.

## Further reading

[Delivery plan](docs/10a-agreed-mvp-schedule.md) · [Platform specification](docs/17-master-ai-build-prompt.md) · [Website specification](docs/18-master-ai-website-build-prompt.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Built by **Thaddeus Tagoe**, Founder of **TTECHNOLOGIES**.
