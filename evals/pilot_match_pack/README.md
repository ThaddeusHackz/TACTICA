# TACTICA Pilot Match Pack — Runnable "Match to Report" Benchmark

This directory contains a complete, rights-cleared, runnable end-to-end validation pack built from **Metrica Sports Open Sample Data (`Sample_Game_2`)**.

## Contents

| File | Purpose |
|---|---|
| `source/Sample_Game_2_RawEventsData.csv` | Anonymized public football match event stream (1,935 raw rows, Metrica Sports Sample Data). |
| `build_pilot_fixtures.py` | Deterministic normalizer + analytics engine transforming raw CSV -> TACTICA canonical JSON schemas (`105x68m`, period/video ms, xG, PPDA, pass%, field tilt). |
| `rights_attestation.json` | Canonical `rights_attestations` record (`source_type: "open_dataset"`) + SHA-256 integrity checksums. |
| `match_metadata.json` | Canonical `orgs`, `clubs`, `teams`, `matches`, and anonymized `players` metadata (`Home 3–2 Away`). |
| `events_expected.json` | 1,941 canonical TACTICA events across all 8 MVP event families + derived `keeper_save` + simulated QA `<0.70` / `0.70–0.90` confidence test items. |
| `clips_manifest.json` | 7 verified clip windows covering every goal, decisive counter-press, corner routine, and penalty + 4 `loan_manager` `search_clips` policy test cases. |
| `metrics_computed.json` | Deterministic team and player metrics computed from `events_expected.json`. |
| `coach_reviewed_report.json` | Structured 6-agent MVP report (`performance_analyst`, `data_analyst`, `set_piece_coach`, `goalkeeping_coach`, `fitness_coach`, `head_coach`) with 100% inline citations and human coach sign-off. |
| `coach_reviewed_report.md` | Human-readable rendered match report. |
| `run_pilot_validation.py` | Zero-dependency validation script verifying cryptographic integrity, schema bounds, metric recomputation, 100% citation coverage/validity, QA confidence gating, and `roles.yaml` / `tools.yaml` permission parity. |

## Run Locally

```bash
# Regenerate fixtures deterministically from source CSV (optional)
python3 evals/pilot_match_pack/build_pilot_fixtures.py

# Run full end-to-end validation suite (must exit 0)
python3 evals/pilot_match_pack/run_pilot_validation.py
```

## Attribution

Data source: **Metrica Sports Sample Data** (`https://github.com/metrica-sports/sample-data`). Anonymized sample data used responsibly with attribution for open football analytics testing and engineering verification.
