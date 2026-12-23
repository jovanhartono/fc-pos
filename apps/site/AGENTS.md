# Website Standards

`@fresclean/site` — the public website at fresclean.id: TanStack Start with Payload 4 beta inside it (ADR-0033), its own Vercel project `fc-site`. Repo-wide rules: `../../AGENTS.md`

## How It Fits

- Payload's REST API lives at `/cms-api`, its admin at `/admin`. `/api/*` is not ours: it forwards to the POS (`POS_API_URL`), and the Stores page reads Stores from there live.
- Payload has its own database (`site` on the fc Neon project), never the POS one. Preview, Development and the laptop all use the dev branch's `site` database (the local Postgres in `.env.example` also works).
- The approved design is the mockups in `docs/mockups/website/`. Build to them; a change of look goes back through a mockup first.

## Environment

- `PAYLOAD_DATABASE_URL` - the `site` database. Each build runs `payload migrate` first
- `PAYLOAD_SECRET` - signs admin sessions
- `POS_API_URL` - the POS address. Read at build time too, so changing it needs a redeploy
- `CDN_BASE_URL`, `S3_*` - the same values as the POS in that environment. Uploads land under `site/media/` with no `dev/`/`prod/` prefix: the bucket already says which environment, and the photo sweep only lists `<env>/orders/`

Runs on port 3000, reading `.env` (see `.env.example`; the storage lines are the same as `packages/server/.env`). `bun --env-file=X scripts/…` loads only X, with no fallback to `.env`; Payload's own commands do fall back to it.

Everything runs on Bun, locally and on Vercel: keep `bun --bun` in the scripts, or `vite` and `payload` start on Node. `patches/payload@…` lets this Payload load on Bun; drop it once payloadcms/payload#20651 is in the version we use.

## Payload

- Payload never pushes its schema: change a collection or global, then `bun run payload migrate:create` and `bun run payload migrate`, and commit the migration. Without a TTY, `migrate:create`'s rename prompts need `script -q /dev/null` with a piped `\r`.
- Scripts on the local API pass `overrideAccess: true` (see `scripts/fill-page-copy.ts`). Versions are on by default in Payload 4.
- GraphQL is off in `payload.config.ts`; nothing uses it. The `graphql` package stays because Payload requires it.

## Pages

- `/` (landing), `/stores`, `/links` (no header or footer) and `/sitemap.xml`; any other address gets the site's 404.
- The before-and-after page was removed on purpose: `/before-and-after` and the old site's `/services/<slug>` redirect to the landing's section. Its Services collection and `before-and-after-page` global stay in Payload to keep the photos.
- Pages are cached at Vercel's edge for 5 minutes (`PAGE_CACHE_HEADERS`), and the site keeps the POS's Store list in memory as long: an admin's change to a Store's Opening hours, Maps link or Active switch shows within about 10 minutes.
- Payload makes a 640px and a 1280px copy of every uploaded photo. `bun scripts/make-photo-variants.ts` makes them for photos uploaded before; running it again changes nothing.
- Pure white, neutral greys. No cream, beige or warm off-white anywhere.
- The real logo (`docs/mockups/website/logo.webp`), never the name set as a wordmark.
- Never show Store codes (CR6, FGS…): they are internal. No prices. English only.
- Copy reads like a person wrote it: no "X, not Y" slogans, no clipped dramatic fragments, no groups of three for rhythm. Don't invent facts, numbers or reviews.
- Glossary words exactly: Store, Item, Service, Order, Member, Tier, Points, Birthday reward.
- Hover looks only under `(hover: hover)`; phones get the same content without them. Check layout and hover changes at 1280px and 390px.
- Pages carry no `noindex`, unlike the POS; only `/admin` and `/cms-api` do.

## Deploy

- A POS-only change doesn't redeploy the site (`vercel.json`'s ignore step).
- The `vercel` CLI run inside a worktree resolves the fc-pos project. Use `vercel api /v10/projects/fc-site/...` or `--project fc-site`.
- On an empty database `/admin` offers "Create first user" to whoever arrives first: create the admin on the login-protected deployment URL before a domain points at it.
