# Teacher/Student Classroom API

A NestJS + MySQL backend for teachers to manage their classes: register students to a teacher, look up students common to a set of teachers, suspend a student, and work out who should receive a given notification.

## Hosted API

Not deployed. Run locally following the instructions below.

## Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 22, NestJS 11 |
| Database | MySQL 8, accessed via Prisma 7 (`@prisma/adapter-mariadb`) |
| Validation | Zod (request/response schemas, global `ZodValidationPipe`) |
| Package manager | Yarn 1 (classic) |

## Prerequisites

- Node.js 22+
- Yarn
- Docker (for the bundled MySQL container) — or any reachable MySQL 8 instance

## Running locally

```bash
# 1. Install dependencies
yarn install

# 2. Configure environment
cp .env.example .env
# defaults in .env.example already match the docker-compose MySQL service below

# 3. Start MySQL (or point .env at your own instance)
yarn compose up -d mysql

# 4. Apply the database schema
yarn prisma migrate deploy
yarn prisma generate

# 5. Start the API
yarn dev
```

The API listens on `http://localhost:1321` (prefixed with `/api`), e.g. `POST http://localhost:1321/api/register`. Interactive API docs (Scalar) are available at `http://localhost:1321/docs` in non-production environments.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/register` | Register one or more students to a teacher |
| `GET` | `/api/common-students` | Retrieve students common to a set of teachers |
| `POST` | `/api/suspend` | Suspend a student |
| `POST` | `/api/retrieve-for-notifications` | Retrieve recipients eligible for a notification |

## Testing

```bash
yarn test # unit tests (business logic, mocked repository — no DB required)
yarn test:e2e # e2e smoke test (boots the full app, needs MySQL running)
```

## Development

```bash
yarn typecheck # TypeScript, no emit
yarn lint # ESLint
yarn lint:fix # ESLint with autofix
yarn build # Production build
```
