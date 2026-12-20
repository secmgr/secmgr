# Contributing to secmgr

Thanks for helping. This guide gets you from a fresh clone to a running app.

## Requirements

- Node 22.18 or newer
- pnpm 12 or newer
- A PostgreSQL 16 or newer database. A free hosted one such as Neon works, or run one locally with `docker compose -f docker/compose.dev.yml up -d`

## Setup

```sh
pnpm install
cp .env.example .env.local
pnpm db:migrate
pnpm dev
```

The app runs at `http://localhost:3000`. Put your database URL in `.env.local` first.

To sign in locally, ask for an email link. Without `RESEND_API_KEY` the link is printed in the terminal running `pnpm dev`. The GitHub button appears once `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are set. The CLI lives in its own repository, [secmgr/cli](https://github.com/secmgr/cli).

## Layout

| Path | What |
| --- | --- |
| `apps/web` | Next.js: homepage, dashboard and the `/api/v1` API |
| `packages/db` | Drizzle schema, SQL migrations and the migration runner |
| `packages/crypto` | Envelope encryption |
| `packages/api` | Request and response schemas shared by the API and its clients |
| `packages/ui` | Design tokens, foundation styles and fonts |

## Migrations

Migrations are plain SQL in `packages/db/migrations`, named with a 4 digit number and a short description:

```
0001_create_auth_tables.sql
0002_create_projects.sql
```

- Create one with `pnpm db:new describe_the_change`. It picks the next number.
- See what has run with `pnpm db:status`.
- Each file runs in its own transaction, so leave out `begin` and `commit`. A file that fails leaves nothing behind.
- Never edit a migration that has been merged. The runner stores a checksum of every applied file and stops if one changes. Write a new migration instead.
- Update `packages/db/src/schema` in the same pull request so the Drizzle schema matches the SQL.

## Before you open a pull request

```sh
pnpm lint
pnpm typecheck
pnpm test
```

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org): `feat(api): add secret history`, `fix(cli): keep the exit code of the child process`. Keep each commit to one change that builds on its own.

## Style

- Sentence case for all UI copy, digits for numbers, verbs first on buttons.
- No em dashes or en dashes, no emoji, no code comments that repeat the code.
- Technical names in UI copy go in mono: `DATABASE_URL`, `staging`.

## Security

Report vulnerabilities to security@secmgr.xyz, never in a public issue. See [SECURITY.md](SECURITY.md).
