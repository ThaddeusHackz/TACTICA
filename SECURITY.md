# Security & Compliance Policy

## Multi-Tenant Isolation
- Every tenant-owned PostgreSQL table enforces `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`.
- Requests must explicitly bind `app.current_org_id` via `tactica_current_org_id()` (`NULLIF(..., '')`). Blank or unset session variables return zero rows.

## Regulatory Hard Boundaries
1. **Medical Data (`FEATURE_MEDICAL=false`):** `get_injury_history`, `club_doctor`, `head_of_sports_science`, and `physiotherapist` fail closed (`HTTP 403`) until GDPR Art. 9 DPIA, signed DPA/BAA, isolated `ENCRYPTION_KEY_MEDICAL`, penetration testing, and Responsible Clinician sign-off are completed.
2. **Minor Protection (FIFA RSTP Art. 19):** U16 players (`age < 16`) cannot be profiled or surfaced in scouting search/shortlists without verified guardian consent and safeguarding attestation.
3. **Media Rights:** Presigned upload URLs are rejected unless a signed `rights_attestations` record exists first. `youtube_demo` assets are strictly capped at `0.62` confidence and excluded from optical tracking and cross-tenant loan sharing.
4. **Secret Hygiene:** Never commit `.env*` files. CI runs automated secret scanning on every pull request.
