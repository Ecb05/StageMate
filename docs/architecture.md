# StageMate Architecture

## Components

- Web: React, TypeScript, Vite, Tailwind CSS. Mobile-first dark UI and PWA foundation.
- Identity: Clerk. The Clerk subject (`sub`) is the application user identifier.
- API: Express. Verifies Clerk sessions and enforces ownership on protected operations.
- Database: Supabase PostgreSQL. Application tables use `clerk_user_id TEXT`, not Supabase Auth UUIDs.
- Storage: Private Supabase Storage buckets for user-provided assets.
- Offline: IndexedDB (Dexie planned) plus a service worker for the application shell.
- Music theory: Shared deterministic TypeScript package.
- Audio processing (planned): Python/FastAPI worker and asynchronous queue.

## Request flow

1. Browser authenticates with Clerk.
2. Browser obtains a Clerk session token.
3. Protected API requests send the token as a bearer token.
4. Express verifies the token and obtains the Clerk user ID.
5. Express performs owner-scoped database operations.
6. Supabase RLS can validate Clerk JWT subjects for direct authenticated database access when third-party auth is configured.

## Security

Never expose a service-role key to the browser. A service-role client bypasses RLS, so every Express query and mutation must explicitly scope to the authenticated Clerk user ID. For browser-to-Supabase access, configure Clerk as a Supabase third-party auth provider and pass a compatible Clerk token.

## Performance mode

The performance renderer consumes a structured, locally available song/setlist model. Scrolling, language switching, and chord transposition are client-side operations and should not need network calls.

## Import and AI processing

Provider adapters isolate metadata and authorized lyrics sources. Uploaded audio is processed asynchronously. Machine-generated chord and transcription results are drafts until the performer confirms them.
