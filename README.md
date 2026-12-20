<h1 align="center">secmgr</h1>

<p align="center"><strong>The open source secret manager for teams.</strong></p>

<p align="center">
  <a href="https://secmgr.xyz">Website</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

---

secmgr keeps every secret for every project and environment in one place. Import a `.env`, compare staging against production, see who changed what, and inject everything into a process with one command.

```sh
secmgr login
secmgr link lumen-api
secmgr run --env staging -- npm run dev
# Injected 24 secrets from lumen-api/staging
```

> secmgr is in early development. The first release is not out yet, and names and commands may change.

## What it does

- **Projects and environments.** Development, staging, production, preview and your own, each with its own color. Production is protected.
- **Encrypted with per-project keys.** AES-256-GCM, data keys wrapped by a master key that never touches the database. Self-host to hold the keys yourself.
- **One command.** `secmgr run` injects secrets into any process. Nothing is written to disk.
- **Every change has an author.** Every edit, reveal and CLI read is in the audit log.

## Run it locally

```sh
pnpm install
cp .env.example .env.local
pnpm db:migrate
pnpm dev
```

Full setup, the repository layout and the migration rules are in [CONTRIBUTING.md](CONTRIBUTING.md). The CLI lives in [secmgr/cli](https://github.com/secmgr/cli).

## Repository

```
apps/web          Next.js: homepage, dashboard and the /api/v1 API
packages/db       Drizzle schema, SQL migrations and runner
packages/crypto   Envelope encryption
packages/api      Shared API schemas
packages/ui       Design tokens, foundation styles and fonts
docker            Self-hosting and local Postgres
```

## License

[MIT](LICENSE)
