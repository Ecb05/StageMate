# Architecture Decision Records

## ADR-001: Clerk is the identity provider
Use Clerk for login, registration, and session management. Store Clerk subject IDs as TEXT in `clerk_user_id` columns.

## ADR-002: Supabase is the application database
Use Supabase PostgreSQL and Storage. Do not depend on `auth.users` for application profiles. Configure Clerk third-party JWT integration for RLS when querying Supabase directly. Express must enforce owner-scoped access when using a service-role client.

## ADR-003: Structured lyrics and chords
Store lyric lines and chord placements as separate records. Chord placement uses a zero-based word/token index.

## ADR-004: Offline-first performance mode
Downloaded setlists are stored locally. The live performance experience does not require API calls.

## ADR-005: Human review for generated content
Automatically generated transliteration and chord suggestions are editable and reviewable. Manual corrections take precedence.
