-- =============================================================================
-- TACTICA Migration 002 — Complete 19-Role Operational Tables + pgvector + Cost Ledger
-- =============================================================================
CREATE TABLE training_sessions (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  team_id           text NOT NULL REFERENCES teams(id),
  match_id          text REFERENCES matches(id),
  day_code          text NOT NULL,
  scheduled_date    date NOT NULL,
  theme             text NOT NULL,
  target_duration_m int NOT NULL,
  target_load_au    int,
  status            text NOT NULL DEFAULT 'draft',
  approved_by       uuid REFERENCES users(id),
  agent_run_id      text REFERENCES agent_runs(id),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE training_drills (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  session_id        text REFERENCES training_sessions(id),
  owner_agent       text NOT NULL,
  title             text NOT NULL,
  phase             text NOT NULL,
  duration_min      int NOT NULL,
  area_metres       text,
  player_counts     jsonb NOT NULL DEFAULT '{}',
  equipment         jsonb NOT NULL DEFAULT '[]',
  organisation      text NOT NULL,
  constraints       jsonb NOT NULL DEFAULT '[]',
  coaching_points   jsonb NOT NULL DEFAULT '[]',
  progressions      jsonb NOT NULL DEFAULT '[]',
  linked_clip_ids   text[] NOT NULL DEFAULT '{}',
  diagram_asset_key text,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE set_piece_routines (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  team_id           text NOT NULL REFERENCES teams(id),
  name              text NOT NULL,
  side_and_type     text NOT NULL,
  phase             text NOT NULL,
  trigger_signal    text,
  setup_json        jsonb NOT NULL,
  delivery_json     jsonb NOT NULL,
  linked_clip_ids   text[] NOT NULL DEFAULT '{}',
  diagram_asset_key text,
  approved_by       uuid REFERENCES users(id),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE nutrition_plans (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  player_id         text NOT NULL REFERENCES players(id),
  match_id          text REFERENCES matches(id),
  period_label      text NOT NULL,
  body_mass_kg      numeric(5,2),
  dietary_flags     text[] NOT NULL DEFAULT '{}',
  plan_json         jsonb NOT NULL,
  supplements_json  jsonb NOT NULL DEFAULT '[]',
  status            text NOT NULL DEFAULT 'draft',
  approved_by       uuid REFERENCES users(id),
  agent_run_id      text REFERENCES agent_runs(id),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE hydration_logs (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  player_id         text NOT NULL REFERENCES players(id),
  recorded_date     date NOT NULL,
  pre_mass_kg       numeric(5,2),
  post_mass_kg      numeric(5,2),
  sweat_rate_l_hr   numeric(4,2),
  urine_sg          numeric(5,3),
  ambient_temp_c    numeric(4,1),
  humidity_pct      int,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE soft_tissue_sessions (
  id                 text PRIMARY KEY,
  org_id             text NOT NULL REFERENCES orgs(id),
  player_id          text NOT NULL REFERENCES players(id),
  scheduled_at       timestamptz NOT NULL,
  modality           text NOT NULL,
  target_zones       text[] NOT NULL DEFAULT '{}',
  duration_min       int NOT NULL,
  soreness_pre_1_10  int CHECK (soreness_pre_1_10 BETWEEN 1 AND 10),
  soreness_post_1_10 int CHECK (soreness_post_1_10 BETWEEN 1 AND 10),
  physio_cleared     boolean NOT NULL DEFAULT true,
  escalated_to_physio boolean NOT NULL DEFAULT false,
  notes              text,
  created_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE relocation_cases (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  player_id         text NOT NULL REFERENCES players(id),
  case_type         text NOT NULL,
  arrival_date      date,
  preferred_lang    text NOT NULL DEFAULT 'en',
  is_minor          boolean NOT NULL DEFAULT false,
  status            text NOT NULL DEFAULT 'open',
  assigned_officer  uuid REFERENCES users(id),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE player_care_tasks (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  case_id           text NOT NULL REFERENCES relocation_cases(id) ON DELETE CASCADE,
  category          text NOT NULL,
  title             text NOT NULL,
  owner_role        text NOT NULL,
  due_date          date,
  status            text NOT NULL DEFAULT 'pending',
  external_refs     jsonb NOT NULL DEFAULT '[]',
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE player_embeddings (
  player_id         text NOT NULL REFERENCES players(id),
  org_id            text NOT NULL REFERENCES orgs(id),
  season_id         text NOT NULL REFERENCES seasons(id),
  position_group    text NOT NULL,
  minutes_sample    int NOT NULL,
  model_version     text NOT NULL,
  style_vector      vector(64) NOT NULL,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, season_id, model_version)
);
CREATE INDEX idx_player_embeddings_hnsw
  ON player_embeddings USING hnsw (style_vector vector_cosine_ops);

CREATE TABLE voice_briefs (
  id                text PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  report_id         text REFERENCES reports(id),
  language_code     text NOT NULL DEFAULT 'en',
  voice_id          text NOT NULL,
  script_sha256     text NOT NULL,
  char_count        int NOT NULL,
  r2_audio_key      text NOT NULL,
  duration_sec      int,
  cost_usd          numeric(8,4) NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, voice_id, script_sha256)
);

CREATE TABLE api_cost_ledger (
  id                bigserial PRIMARY KEY,
  org_id            text NOT NULL REFERENCES orgs(id),
  match_id          text REFERENCES matches(id),
  agent_run_id      text REFERENCES agent_runs(id),
  provider          text NOT NULL,
  operation         text NOT NULL,
  units_consumed    numeric(12,4) NOT NULL,
  cost_usd          numeric(10,6) NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_cost_ledger_org_day ON api_cost_ledger (org_id, created_at DESC);
