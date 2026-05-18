# JustStats

Free, unlimited natural-language NBA stats search.

## Phase 1 MVP

NBA only. See [`docs/PLAN.md`](docs/PLAN.md) for the full implementation plan.

## Local development

```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — Next.js dev server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`
- `npm test` — Vitest unit tests
