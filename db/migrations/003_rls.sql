-- =============================================================================
-- TACTICA Migration 003 — Strict Multi-Tenant Row-Level Security (FORCE RLS)
-- =============================================================================
CREATE OR REPLACE FUNCTION tactica_current_org_id() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_org_id', true), '')::text;
$$;

ALTER TABLE orgs ENABLE ROW LEVEL SECURITY;
ALTER TABLE orgs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS orgs_tenant_isolation ON orgs;
CREATE POLICY orgs_tenant_isolation ON orgs
  FOR ALL
  USING (id = tactica_current_org_id())
  WITH CHECK (id = tactica_current_org_id());

DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'memberships','clubs','teams','competitions','players','contracts',
    'matches','assets','rights_attestations','events','metrics','clips',
    'reports','agent_runs','load_records','injuries','shortlists',
    'scout_reports','loans','audit_logs','jobs','training_sessions',
    'training_drills','set_piece_routines','nutrition_plans',
    'hydration_logs','soft_tissue_sessions','relocation_cases',
    'player_care_tasks','player_embeddings','voice_briefs','api_cost_ledger'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I FOR ALL '
      'USING (org_id IS NOT NULL AND org_id = tactica_current_org_id()) '
      'WITH CHECK (org_id IS NOT NULL AND org_id = tactica_current_org_id());',
      tbl
    );
  END LOOP;
END $$;

ALTER TABLE lineups ENABLE ROW LEVEL SECURITY;
ALTER TABLE lineups FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON lineups FOR ALL
  USING (EXISTS (SELECT 1 FROM matches m WHERE m.id = lineups.match_id AND m.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM matches m WHERE m.id = lineups.match_id AND m.org_id = tactica_current_org_id()));

ALTER TABLE shots ENABLE ROW LEVEL SECURITY;
ALTER TABLE shots FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON shots FOR ALL
  USING (EXISTS (SELECT 1 FROM matches m WHERE m.id = shots.match_id AND m.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM matches m WHERE m.id = shots.match_id AND m.org_id = tactica_current_org_id()));

ALTER TABLE camera_calibrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE camera_calibrations FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON camera_calibrations FOR ALL
  USING (EXISTS (SELECT 1 FROM matches m WHERE m.id = camera_calibrations.match_id AND m.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM matches m WHERE m.id = camera_calibrations.match_id AND m.org_id = tactica_current_org_id()));

ALTER TABLE tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracks FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON tracks FOR ALL
  USING (EXISTS (SELECT 1 FROM matches m WHERE m.id = tracks.match_id AND m.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM matches m WHERE m.id = tracks.match_id AND m.org_id = tactica_current_org_id()));

ALTER TABLE possessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE possessions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON possessions FOR ALL
  USING (EXISTS (SELECT 1 FROM matches m WHERE m.id = possessions.match_id AND m.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM matches m WHERE m.id = possessions.match_id AND m.org_id = tactica_current_org_id()));

ALTER TABLE report_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_sections FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON report_sections FOR ALL
  USING (EXISTS (SELECT 1 FROM reports r WHERE r.id = report_sections.report_id AND r.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM reports r WHERE r.id = report_sections.report_id AND r.org_id = tactica_current_org_id()));

ALTER TABLE findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE findings FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON findings FOR ALL
  USING (EXISTS (SELECT 1 FROM reports r WHERE r.id = findings.report_id AND r.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM reports r WHERE r.id = findings.report_id AND r.org_id = tactica_current_org_id()));

ALTER TABLE citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE citations FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON citations FOR ALL
  USING (EXISTS (SELECT 1 FROM findings f JOIN reports r ON r.id = f.report_id WHERE f.id = citations.finding_id AND r.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM findings f JOIN reports r ON r.id = f.report_id WHERE f.id = citations.finding_id AND r.org_id = tactica_current_org_id()));

ALTER TABLE agent_tool_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_tool_calls FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON agent_tool_calls FOR ALL
  USING (EXISTS (SELECT 1 FROM agent_runs ar WHERE ar.id = agent_tool_calls.agent_run_id AND ar.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM agent_runs ar WHERE ar.id = agent_tool_calls.agent_run_id AND ar.org_id = tactica_current_org_id()));

ALTER TABLE rehab_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE rehab_plans FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON rehab_plans FOR ALL
  USING (EXISTS (SELECT 1 FROM injuries i WHERE i.id = rehab_plans.injury_id AND i.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM injuries i WHERE i.id = rehab_plans.injury_id AND i.org_id = tactica_current_org_id()));

ALTER TABLE shortlist_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE shortlist_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON shortlist_entries FOR ALL
  USING (EXISTS (SELECT 1 FROM shortlists s WHERE s.id = shortlist_entries.shortlist_id AND s.org_id = tactica_current_org_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM shortlists s WHERE s.id = shortlist_entries.shortlist_id AND s.org_id = tactica_current_org_id()));

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
