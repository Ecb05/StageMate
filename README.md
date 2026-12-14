# StageMate

A mobile-first live music performance companion for singers, guitarists, instrumentalists, and bands.

StageMate helps performers prepare songs, organize setlists, read lyrics with chords, and perform confidently — including Indian-language lyrics with Roman transliteration.

## Product direction

- Platform: installable, offline-capable PWA
- Audience: solo performers, bands, singers, and instrumentalists
- Song input: provider search, user uploads, and manual entry
- Languages: Indian languages, starting with Telugu
- Chord workflow: manual editing plus optional AI-assisted suggestions
- Identity: Clerk
- Database and storage: Supabase PostgreSQL and Storage
- Backend: Express + TypeScript
- Frontend: React + TypeScript + Vite + Tailwind CSS

## Monorepo

- `apps/web`: React PWA
- `apps/api`: Express API
- `packages/shared-types`: shared domain contracts
- `packages/music-theory`: deterministic chord utilities
- `supabase/migrations`: versioned PostgreSQL schema
- `docs`: architecture decisions

## Getting started

Requirements: Node.js 22+, pnpm 9+, a Clerk application, and a Supabase project.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Vite runs at http://localhost:5173 and proxies `/api` to Express at http://localhost:3001.

## Authentication and database identity

Clerk is the identity provider. Application records use the Clerk subject as a text identifier (`clerk_user_id`); this schema does not depend on `auth.users`.

For direct browser-to-Supabase access, configure Clerk as a third-party JWT provider in Supabase and pass a compatible Clerk session token. The Express API independently verifies Clerk sessions. Never expose a Supabase service-role key in browser code.

## Current implementation

- Dark responsive dashboard shell
- Clerk sign-in / sign-up integration points
- Express health and protected identity endpoints
- Shared song, lyric, chord, setlist, and performance types
- Deterministic chord transposition utility
- Initial Clerk-compatible song and setlist schema

Lyrics editing, transliteration providers, complete setlist workflows, audio processing, and offline downloads are next.

## Conventions

- Store lyrics and chords as structured data, never as formatted HTML blobs.
- Keep original chord arrangements immutable; calculate transposition at runtime.
- Keep live performance independent of network requests.
- Machine-generated lyrics, transliterations, and chord suggestions require human review.
- Respect copyright and provider terms when importing song content.
