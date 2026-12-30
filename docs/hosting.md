# Hosting Quinch Theft Auto 67

[Play on quinchy.dev](https://quinch-theft-auto-67.quinchy.dev) · [Local setup](../README.md#run-locally)

Cloudflare Workers serves the Vite build. A single named [Durable Object](https://developers.cloudflare.com/durable-objects/) runs the Colyseus room and the simulation for up to ten players. A second object handles Better Auth requests so password hashing stays out of the game loop. The objects use Cloudflare's SQLite-backed class format. The game keeps accounts, sessions, [player settings and progress](persistence.md), positions, floor heights, private spawn beacons and the shared fire in PostgreSQL through Prisma. The room releases its timers when empty. An update can disconnect active players, so check `/api/world` before deploying.

Anyone can register with a traveler name, email address and password. Registration signs players in immediately. There is no outgoing mail provider, email ownership check or password reset service. Do not grant privileges based on an unverified address. The browser sends a same-origin session cookie to reserve a seat. Colyseus uses a short-lived, single-use seat for its WebSocket upgrade.

Proximity voice uses the same WebSocket. Serve the game over HTTPS or local loopback for microphone access. The room shares each player's mic switch and forwards audio only to other players within 64 metres. Each browser detects speech from its own microphone and the audio it receives. Audio stays out of chat history and saves.

Each active speaker sends about 16 KB/s of mono audio before framing. Each nearby listener receives that much per speaker. The game skips sustained silence and stops sending audio when nobody else is in range.

## Prepare a fresh PostgreSQL database

1. Install Node.js 22.13 or newer and pnpm 10.29.3. Run `pnpm install --frozen-lockfile` to generate both Prisma clients.
2. Use an empty database with a dedicated role that owns the tables in `public`. Put its connection URL in the ignored `.env` file as `DATABASE_URL`. On [Neon](https://neon.com/docs/guides/prisma), use the pooled hostname for this URL and set `DIRECT_URL` to the direct endpoint for the same database, branch and role. Use `sslmode=verify-full` with a publicly trusted certificate.
3. Verify the target and run `pnpm db:migrate` once. The CLI prefers `DIRECT_URL`. The runtime only uses `DATABASE_URL`. The [migrations](../prisma/migrations) seed one world row and enable row-level security without public policies. A separate non-owner runtime role needs its own grants and policies.
4. Generate a server-only secret, for example with `openssl rand -hex 48`. Keep it stable across deployments. Set `BETTER_AUTH_URL` to the site's exact origin, without a path or trailing slash.

For a local Node server using Better Auth, use `.env` with the three settings in [.env.example](../.env.example). Use `http://127.0.0.1:5173` for `pnpm dev` or `http://127.0.0.1:2567` for `pnpm build && pnpm start`. The Node server can also run with `docker compose up --build`. Set the public HTTPS origin for a reverse proxy and forward WebSocket upgrades.

## Automatic releases from main

[Publish game](../.github/workflows/deploy.yml) runs on pushes to `main` that change anything outside Markdown, `docs/` and `.github/`. The [Actions page](https://github.com/QuinchTeam/quinch-theft-auto-67/actions/workflows/deploy.yml) shows each run. Use **Run workflow** on `main` to publish manually. Select **Check the current live build without deploying** for a read-only comparison.

The workflow checks types, runs the game tests and tests multiplayer against a disposable database. It builds the game with the pinned dependencies and checks the room. If players are online, it waits up to five minutes for them to leave before publishing. Players still connected may need to reload. A queued run stops if newer game code has reached `main`.

After publishing, the workflow checks `/health`, `/api/world` and the live HTML, JavaScript and CSS against the build. If verification fails, check the live site and the Worker version before retrying. An upload may have already succeeded.

### One-time GitHub setup

Restrict the GitHub `production` environment to the `main` branch. For the existing deployment, create a Cloudflare [account API token](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/) with two policies.

| Scope | Resource | Permissions |
| --- | --- | --- |
| Specified Workers | `quinch-theft-auto-67` | Individual Workers · Editor |
| Specified Domains | `quinchy.dev` | Workers Routes Write and Zone Read |

If you changed an account-wide template, clear **Workers Scripts Write** under **Other selected permissions**. The [per-Worker Editor role](https://developers.cloudflare.com/workers/authorization/workers/) allows updates to this Worker. Review both policies and save the token as a GitHub environment secret. From the repository, these commands prompt for the values privately.

```sh
gh secret set CLOUDFLARE_ACCOUNT_ID --env production
gh secret set CLOUDFLARE_API_TOKEN --env production
```

The database URL and authentication secret stay in Cloudflare. The publishing workflow runs migrations only against a disposable test database. Verify the production target and run `pnpm db:migrate` separately **before pushing code that needs the new columns to main**.

For existing worlds, the [spawn beacon migration](../prisma/migrations/20261228000000_spawn_beacon/migration.sql) adds four nullable columns to `travelers` and preserves existing positions. Players who lost a beacon before that update need to place one again. The [preferences migration](../prisma/migrations/20261230000000_traveler_preferences/migration.sql) preserves both positions and beacons. Players can [import their previous choices](persistence.md#existing-accounts) on their first visit.

## Run and publish the Worker

For a local Cloudflare runtime, put a **test** database URL, a separate `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL=http://127.0.0.1:8787` in the ignored `.dev.vars` file. Run `pnpm worker:dev` and open [127.0.0.1:8787](http://127.0.0.1:8787). This uses real PostgreSQL connections. Use separate databases for tests and production.

The [Wrangler config](../wrangler.jsonc) sets the [custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) and its Better Auth origin. Update both together if the hostname changes. The game uses [Workers and SQLite-backed Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/). The free plan has daily request and duration limits. Sustained multiplayer traffic can exhaust those limits.

The island stores the four [boss respawn deadlines](bosses.md) under `boss-respawns` in the World Durable Object. Only a final defeat updates this record. Deadlines survive an empty room and a sleeping Worker. The local Node server keeps them in memory until restart.

The `World` Durable Object loads the simulation and storage modules during initialization. Importing either at the top of the Worker builds the island during [Worker startup](https://developers.cloudflare.com/workers/platform/limits/#worker-startup-time) and can exceed Cloudflare's one-second limit. After `pnpm build:client`, use `pnpm exec wrangler check startup --outfile /tmp/game.cpuprofile` to profile startup locally.

Run `pnpm test:db` with Docker available to test migrations, account creation, session revocation and two players joining a local Cloudflare runtime. The test creates a disposable PostgreSQL 17 database and discards its test accounts and saves on exit. It needs no provider login.

To publish, authenticate Wrangler for the correct account. For a first deployment, use a private JSON file outside the repository with exactly `DATABASE_URL` and `BETTER_AUTH_SECRET`. Only pass the pooled runtime URL. Use the direct connection for migrations on a trusted machine.

```sh
pnpm test
pnpm test:db
pnpm db:migrate
pnpm worker:deploy --secrets-file /private/path/production.json
```

For a manual recovery, check `/api/world` and run `pnpm worker:deploy` from the intended revision with the stored Cloudflare secrets. Use `pnpm exec wrangler deploy --dry-run` after a build to verify the bundle locally. To test multiplayer, join from two browser profiles, then leave and rejoin to verify a saved position. `/health` checks the HTTP handler only.

## Move to another PostgreSQL host

For a **Better Auth world**, move the whole database. Pause writes after everyone leaves, take a backup, and restore it into an empty database. A PostgreSQL custom-format dump of the game's `public` schema includes the four auth tables, both game tables and `_prisma_migrations`. Use `pg_dump` and `pg_restore` compatible with the server versions. Restore with the destination owner and omit provider-specific owners and grants. Verify account counts, traveler UUIDs, `floor_y` and fire state. Update the runtime and migration URLs, retain the auth secret, run `pnpm db:migrate` and redeploy. Keep the old database available until logins and saved positions are verified.

For the **existing local Supabase world**, the default [local commands](../README.md#run-locally) keep the original Supabase credentials, migrations and user IDs. No production service key is required. The Node server can use the original Supabase login with another PostgreSQL database by setting `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `DATABASE_URL` while omitting both Better Auth settings. This legacy mode requires `FRIEND_EMAILS` in production.

Only when retaining the same external identity provider, migrate both the source and an empty destination to the current schema. Use `pnpm db:copy` with `SOURCE_DATABASE_URL` and `TARGET_DATABASE_URL`. It copies traveler UUIDs, positions, beacons, settings and the fire in one transaction and refuses an occupied destination. It leaves users and passwords with the original provider. A new Better Auth account with the same email has a different UUID. Never match accounts by unverified email.
