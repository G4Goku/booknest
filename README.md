# BookNest

Appointment booking for small businesses, built with Next.js 16 and PostgreSQL 17.
See [PROJECT_SPEC.md](PROJECT_SPEC.md) for what it does and [ROADMAP.md](ROADMAP.md) for the build order.

**Status:** Phase 0 (project setup).

## Run it locally

You need Node.js 20.9 or later and Docker.

```bash
npm install
cp .env.example .env
docker compose up -d
npm run dev
```

Then open http://localhost:3000.

If port 5432 is already taken, set `POSTGRES_PORT=5433` in `.env` and use the same port in `DATABASE_URL`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm test` / `npm run test:watch` | Unit tests (Vitest) |
| `npm run format` / `npm run format:check` | Prettier |
| `npm run db:generate` | Create a SQL migration from schema changes |
| `npm run db:migrate` | Apply migrations |
| `npm run db:studio` | Browse the database |
| `npm run email:dev` | Preview emails on port 3001 |
