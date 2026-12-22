# TACTICA Pilot Match Report — Pilot Home XI 3–2 Pilot Away XI

> **Status:** Approved with Edits (`human_edit_rate: 14%`) · **Model:** `gemini-3.8-flash`  
> **Source Attestation:** `rat_pilot_metrica_g2` (`open_dataset` — Metrica Sports Sample Game 2, anonymized)  
> **Medical Module:** `FEATURE_MEDICAL=false` (Non-medical match workload flags only)  
> **Coach Review:** Domain Coach Advisor (Pilot Review) · Mean Rubric Score: `4.63 / 5.0`

---

## Executive Summary

Pilot Home XI defeated Pilot Away XI **3–2** (`[M:tm_pilot_home.goals]`, `[M:tm_pilot_away.goals]`) despite trailing slightly on total expected goals (**1.827 vs 1.981 xG**, `[M:tm_pilot_home.xg]`, `[M:tm_pilot_away.xg]`). All three Home goals followed high- or counter-pressing recoveries (`[C:clp_pilot_001 @ 07:45]`, `[C:clp_pilot_003 @ 49:15]`, `[C:clp_pilot_007 @ 80:30]`), backed by **56.3%** estimated possession share (`[M:tm_pilot_home.possession_share_est_pct]`) and **56.6%** field tilt (`[M:tm_pilot_home.field_tilt_pct]`).

---

## 1. Performance Analyst — Pressing Triggers & Transition Vulnerability

- **Territorial Control:** Pilot Home XI recorded **13 shots (7 on target)** and **543 completed passes (86.9%)** across **625 attempts** (`[M:tm_pilot_home.shots]`, `[M:tm_pilot_home.shots_on_target]`, `[M:tm_pilot_home.passes_completed]`, `[M:tm_pilot_home.pass_completion_pct]`).
- **Decisive Pressing Pattern (3 of 3 Goals):**
  1. `07:45 -> 08:08` — `Player 7` won a tackle & theft (`[E:evt_pilot_0189]`), initiating an 8-pass sequence finished by `Player 10` (`[E:evt_pilot_0199]`, `[C:clp_pilot_001 @ 07:45]`).
  2. `49:15 -> 49:19` — `Player 10` counter-pressed for a final-third interception (`[E:evt_pilot_1115]`) before `Player 9` headed home (`[E:evt_pilot_1119]`, `[C:clp_pilot_003 @ 49:15]`). *Note (confidence 0.78, pending QA review):* medium-confidence tagging indicates `Player 9` won the immediate aerial duel (`[E:evt_pilot_1118]`, `[C:clp_pilot_003 @ 49:19]`).
  3. `80:30 -> 80:41` — `Player 6` won a counter-press tackle (`[E:evt_pilot_1717]`) leading to `Player 12`'s winner (`[E:evt_pilot_1724]`, `[C:clp_pilot_007 @ 80:30]`).
- **Transition & Penalty Vulnerability:** Away scored at `35:22` directly after `Player 17` won a midfield aerial duel (`[E:evt_pilot_0817]`, `[E:evt_pilot_0824]`, `[C:clp_pilot_002 @ 35:22]`), and converted a `76:40` penalty after `Player 7` conceded a handball at `74:30` (`[E:evt_pilot_1669]`, `[E:evt_pilot_1672]`, `[C:clp_pilot_006 @ 76:40]`).

## 2. Data Analyst — Metric Pack

| Metric | Pilot Home XI | Pilot Away XI |
|---|---:|---:|
| Goals | 3 | 2 |
| Shots (On Target) | 13 (7) | 11 (4) |
| Expected Goals (xG) | 1.827 | 1.981 *(incl. 0.780 pen)* |
| Passes Completed / Attempted | 543 / 625 (86.9%) | 421 / 490 (85.9%) |
| Progressive Passes | 69 | 62 |
| Final-Third Passes | 142 | 109 |
| PPDA | 4.95 | 4.76 |
| Field Tilt | 56.6% | 43.4% |

- Standout creators/finishers: `Player 10` (`0.861 xG`, `3` shots, `1` goal, `[M:pl_home_10.xg]`) and `Player 9` (`0.660 xG`, `4` shots, `55` completed passes, `[M:pl_home_09.xg]`).

## 3. Set-Piece Coach — Corners & Free Kicks

- Home took **4 corners** and **18 free kicks** (`[M:tm_pilot_home.corners]`, `[M:tm_pilot_home.free_kicks]`), seeing initial deliveries intercepted at `06:58` and `54:56` (`[E:evt_pilot_0168]`, `[E:evt_pilot_1225]`), though `Player 9`'s recycled `65:46` corner created `Player 10`'s `0.399 xG` saved shot (`[E:evt_pilot_1469]`, `[E:evt_pilot_1480]`, `[C:clp_pilot_005 @ 65:55]`).
- Away `Player 20` took all **3 Away corners** (`[M:pl_away_20.corners_taken]`), including a short-corner sequence at `57:21` creating a shot at `57:27` (`[E:evt_pilot_1273]`, `[E:evt_pilot_1278]`, `[C:clp_pilot_004 @ 57:21]`).

## 4. Goalkeeping Coach — Shot-Stopping & Distribution

- **Home GK (`Player 11`):** 2 saves from 4 shots on target faced (`[M:pl_home_11.keeper_saves]`, `[E:evt_pilot_0981_save]`, `[E:evt_pilot_1336_save]`) + 15 completed passes (`[M:pl_home_11.passes_completed]`).
- **Away GK (`Player 25`):** 4 saves from 7 Home shots on target (`[M:pl_away_25.keeper_saves]`), highlighted by a close-range stop on `Player 10` (`65:55`, `[E:evt_pilot_1480_save]`, `[C:clp_pilot_005 @ 65:55]`) and stoppage-time free-kick save (`93:15`, `[E:evt_pilot_1928_save]`).

## 5. Fitness & Conditioning Coach — Workload & Discipline (`FEATURE_MEDICAL=false`)

- Home logged **19 tackles won**, **74 interceptions**, and **3 yellow cards** (`Player 10`, `Player 4`, `Player 7` — `[E:evt_pilot_1064]`, `[E:evt_pilot_1267]`, `[E:evt_pilot_1670]`) at **4.95 PPDA** (`[M:tm_pilot_home.ppda]`).
- Schedule MD+1 active recovery prior to high-speed running blocks; GPS/sRPE import required for ACWR calculation.

## 6. Head Coach — Next-Match Tactical Options (Human Selection Preserved)

- **Option A — 4-3-3 Aggressive Counter-Press:** Keeps the high-press recovery triggers behind all 3 goals (`[E:evt_pilot_0189]`, `[E:evt_pilot_1115]`, `[E:evt_pilot_1717]`). *Trade-off:* exposes central aerial rest-defence (`[C:clp_pilot_002 @ 35:22]`).
- **Option B — 4-2-3-1 Controlled Mid-Block:** Protects central second balls with a double pivot while retaining wide crossing output (`[E:evt_pilot_1119]`). *Trade-off:* higher PPDA (`> 4.95`, `[M:tm_pilot_home.ppda]`) and fewer immediate final-third turnovers.
