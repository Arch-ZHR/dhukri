# Dhukri

Dhukri helps people in Kuwait prepare inquiries about forgotten bank accounts, track each bank's reply, and organize safe follow-up steps.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/dhukri` — bilingual Arabic-first web app and visual system
- `artifacts/api-server` — shared Express API service for future backend features
- `lib/api-spec/openapi.yaml` — API contract source of truth

## Architecture decisions

- The first version keeps profile details, generated letters, and inquiry statuses in React state only; they are cleared on refresh or close.
- The browser stores only the language preference in localStorage.
- Letters are generated locally in Arabic and English and leave the Civil ID blank for handwriting.
- Bank requests are never sent automatically; people use each bank's official channels.
- The Express service remains available for future AI features; no AI or persistence endpoints are connected yet.

## Product

People can prepare bilingual inquiry letters for banks listed by the Central Bank of Kuwait, track whether they sent each letter, record replies, and review a report with general claim-safety guidance.

## User preferences

- Free only: no payments or paid services.
- Arabic-first with an English switch; every user-facing message must exist in both languages.
- Do not use bank logos. Use bank names and simple colored initial badges.
- Use a calm navy-and-gold private-bank visual direction with a subtle Sadu-inspired geometric accent.

## Gotchas

- Never collect or store Civil ID numbers, bank account numbers, passwords, or PINs. Do not add fields that could invite them.
- Keep the Civil ID field blank in letters so the user fills it by hand.
- Do not promise an account exists or that funds can be recovered; Dhukri is not a bank or government service.
- The planned next persistence step uses Supabase email login; do not persist user records before that work is requested.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
