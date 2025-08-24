# Expense Tracker API (TypeScript · Express · Prisma · PostgreSQL)

A secure, production‑ready REST API for tracking **income** and **expenses**, with JWT auth, Zod validation, Prisma ORM, and PostgreSQL. This README covers architecture, setup, and endpoint usage end‑to‑end (https://roadmap.sh/projects/expense-tracker-api).

---

## ✨ Features

- **Auth**: Register, login, `Bearer` JWT, `/api/auth/me`
- **Transactions**: CRUD, pagination, filtering, sorting
- **Categories**: User‑scoped income/expense categories
- **Summaries**: Totals by **type** or **category** in a date range
- **Validation**: Zod request schemas
- **Security**: Helmet, CORS, rate limiting, hashed passwords
- **DX**: TypeScript, Prisma, ts-node-dev, Docker Compose for Postgres

---

## 📁 Project Structure

```
expense-tracker-api/
├─ prisma/
│  ├─ schema.prisma
│  └─ seed.ts            (optional)
├─ src/
│  ├─ app.ts
│  ├─ index.ts
│  ├─ env.ts
│  ├─ lib/
│  │  └─ prisma.ts
│  ├─ middleware/
│  │  ├─ auth.ts
│  │  └─ error.ts
│  ├─ types/
│  │  └─ express.d.ts
│  ├─ utils/
│  │  ├─ jwt.ts
│  │  └─ password.ts
│  ├─ modules/
│  │  ├─ auth/
│  │  │  ├─ auth.routes.ts
│  │  │  └─ auth.controller.ts
│  │  ├─ categories/
│  │  │  ├─ category.routes.ts
│  │  │  └─ category.controller.ts
│  │  └─ transactions/
│  │     ├─ transaction.routes.ts
│  │     └─ transaction.controller.ts
├─ .env
├─ docker-compose.yml
├─ package.json
└─ tsconfig.json
```

---

## 🧰 Tech Stack

- **Node.js** + **TypeScript**
- **Express** (REST)
- **Prisma** (ORM) + **PostgreSQL**
- **Zod** (validation)
- **JWT** (auth), **bcryptjs** (password hashing)
- **helmet**, **cors**, **express-rate-limit** (security)

---

## 🚀 Quick Start

### 1) Prerequisites
- Node.js **18+** (or 20+)
- Docker (optional but recommended) or a local PostgreSQL

### 2) Clone & Install
```bash
git clone <your-repo-url> expense-tracker-api
cd expense-tracker-api
npm i
```

### 3) Environment
Create `.env`:
```
DATABASE_URL="postgresql://expense_user:expense_pass@localhost:5432/expense_db?schema=public"
JWT_SECRET="supersecret_change_me"
PORT=3000
```

### 4) Database (via Docker)
`docker-compose.yml`:
```yaml
version: "3.9"
services:
  db:
    image: postgres:16
    container_name: expense_db
    environment:
      POSTGRES_USER: expense_user
      POSTGRES_PASSWORD: expense_pass
      POSTGRES_DB: expense_db
    ports:
      - "5432:5432"
    volumes:
      - pgdata_expense:/var/lib/postgresql/data
volumes:
  pgdata_expense:
```
Start DB:
```bash
docker compose up -d
```

### 5) Prisma
```bash
npx prisma generate
npm run prisma:migrate   # runs: prisma migrate dev --name init
# Optional GUI: npx prisma studio
```

### 6) Run
```bash
npm run dev    # ts-node-dev, http://localhost:3000
# or
npm run build && npm start
```

Health check: `GET /health` → `{ "ok": true }`

---

## 📜 Scripts

```jsonc
{
  "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
  "build": "tsc",
  "start": "node dist/index.js",
  "prisma:generate": "prisma generate",
  "prisma:migrate": "prisma migrate dev --name init",
  "prisma:studio": "prisma studio",
  "seed": "ts-node-dev prisma/seed.ts"
}
```

---

## 🗄️ Data Model (Prisma)

```prisma
enum TransactionType {
  INCOME
  EXPENSE
}

model User {
  id           String       @id @default(cuid())
  email        String       @unique
  name         String?
  passwordHash String
  createdAt    DateTime     @default(now())
  categories   Category[]
  transactions Transaction[]
}

model Category {
  id        String       @id @default(cuid())
  name      String
  type      TransactionType
  userId    String
  user      User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime     @default(now())
  txs       Transaction[]
  @@unique([userId, name, type])
}

model Transaction {
  id           String          @id @default(cuid())
  userId       String
  user         User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  categoryId   String?
  category     Category?       @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  type         TransactionType
  amountCents  Int
  currency     String          @default("USD")
  occurredAt   DateTime
  description  String?
  createdAt    DateTime        @default(now())
  updatedAt    DateTime        @updatedAt
  @@index([userId, occurredAt])
  @@index([userId, type])
}
```

> **Notes**
> - Amounts are stored in **cents** (integer).  
> - `occurredAt` must be an ISO date (e.g., `2025-08-20` or `2025-08-20T10:30:00Z`).  
> - Categories are **user-scoped** and typed (`INCOME` or `EXPENSE`).

---

## 🔐 Auth

- **Register** and **login** issue a JWT (`accessToken`).
- All protected endpoints expect `Authorization: Bearer <token>`.

---

## 📚 API Reference

Base URL: `http://localhost:${PORT}` (default `3000`)

### Auth

#### POST `/api/auth/register`
Body:
```json
{ "email": "anna@example.com", "password": "StrongPass123", "name": "Anna" }
```
Response `201`:
```json
{
  "user": { "id": "...", "email": "anna@example.com", "name": "Anna" },
  "accessToken": "<JWT>"
}
```

#### POST `/api/auth/login`
Body:
```json
{ "email": "anna@example.com", "password": "StrongPass123" }
```
Response `200`:
```json
{
  "user": { "id": "...", "email": "anna@example.com", "name": "Anna" },
  "accessToken": "<JWT>"
}
```

#### GET `/api/auth/me` (protected)
Headers: `Authorization: Bearer <token>`  
Response `200`:
```json
{ "user": { "id": "...", "email": "anna@example.com", "name": "Anna", "createdAt": "..." } }
```

---

### Categories (protected)

#### GET `/api/categories`
Response `200`:
```json
{ "items": [ { "id": "...", "name": "Salary", "type": "INCOME", "userId": "...", "createdAt": "..." } ] }
```

#### POST `/api/categories`
Body:
```json
{ "name": "Groceries", "type": "EXPENSE" }
```
Response `201`:
```json
{ "category": { "id": "...", "name": "Groceries", "type": "EXPENSE", "userId": "...", "createdAt": "..." } }
```

#### DELETE `/api/categories/:id`
Response `204` (no body)

> **Ownership**: Controllers scope reads/creates by `userId`. Deletions are implemented as `delete({ where: { id } })` in the starter; tighten to `deleteMany({ where: { id, userId: req.userId! } })` if you want strict ownership checks on delete.

---

### Transactions (protected)

#### GET `/api/transactions`
Query params:
- `page` (default `1`), `pageSize` (default `20`, max `100`)
- `type` = `INCOME|EXPENSE`
- `categoryId`
- `from` ISO date, `to` ISO date
- `sort` in `occurredAt:asc|desc` or `amountCents:asc|desc` (default `occurredAt:desc`)

Response `200`:
```json
{
  "total": 1, "page": 1, "pageSize": 20,
  "items": [
    {
      "id": "...", "userId": "...",
      "type": "EXPENSE", "amountCents": 2599, "currency": "USD",
      "occurredAt": "2025-08-20T00:00:00.000Z",
      "categoryId": "...", "description": "Fruit",
      "createdAt": "...", "updatedAt": "..."
    }
  ]
}
```

#### GET `/api/transactions/:id`
Response `200`:
```json
{ "transaction": { "...": "..." } }
```

#### POST `/api/transactions`
Body:
```json
{
  "type": "EXPENSE",
  "amountCents": 2599,
  "currency": "USD",
  "occurredAt": "2025-08-20",
  "categoryId": "<groceriesId>",
  "description": "Fruit"
}
```
Response `201`:
```json
{ "transaction": { "...": "..." } }
```

#### PATCH `/api/transactions/:id`
Body (partial of POST):
```json
{ "description": "Fruit & veggies" }
```
Response `200`:
```json
{ "transaction": { "...": "..." } }
```

#### DELETE `/api/transactions/:id`
Response `204`

#### GET `/api/transactions/summary`
Query:
- `from` ISO date (required)
- `to` ISO date (required)
- `groupBy` = `type|category` (default `category`)

Response examples:

**groupBy=type**
```json
{ "data": [ { "type": "EXPENSE", "_sum": { "amountCents": 129900 } }, { "type": "INCOME", "_sum": { "amountCents": 156000 } } ] }
```

**groupBy=category**
```json
{
  "data": [
    { "categoryId": "abc", "categoryName": "Groceries", "type": "EXPENSE", "amountCents": 52900 },
    { "categoryId": "def", "categoryName": "Rent",      "type": "EXPENSE", "amountCents": 70000 }
  ]
}
```

---

## 🔎 Validation

- **Auth**: `email`, strong `password` (min 8), optional `name`
- **Categories**: `name` (non-empty), `type` (`INCOME|EXPENSE`)
- **Transactions**:
  - `type` (`INCOME|EXPENSE`)
  - `amountCents` positive integer
  - `currency` ISO-4217 **3-letter** (default `USD`)
  - `occurredAt` ISO date
  - optional `categoryId` (validated belongs to user and matches `type`)

---

## 🛡️ Security

- **JWT** (`Authorization: Bearer <token>`)
- **Password hashing** (`bcryptjs`, salt rounds = 10)
- **Helmet**, **CORS**, **Rate limit** (120 req/min by default)
- Avoid logging secrets; never return password hashes

---

## 🧪 Testing (suggested)

Add **Jest** + **supertest**:
```bash
npm i -D jest ts-jest @types/jest supertest @types/supertest
npx ts-jest config:init
```
- Spin up a separate test DB (e.g., `expense_db_test`).
- Run migrations before tests; reset DB between suites.

---

## 📐 OpenAPI/Swagger (optional)

Use `swagger-jsdoc` + `swagger-ui-express` or generate from JSDoc annotations. Mount at `/docs` and protect in non-dev environments if needed.

---

## 🧩 Tips & Extensions

- **Strict ownership** on deletes (`deleteMany` with `userId` filter).
- **Soft delete** via `deletedAt` fields.
- **Multi-currency** with FX conversion service.
- **Monthly budgets** and alerts when overspending.
- **Refresh tokens** and session revocation.

---

## 🛠️ Troubleshooting

- **Prisma client not generated** → run `npx prisma generate`.
- **Migrations fail** → check `DATABASE_URL`, ensure Postgres is running, then `prisma migrate reset` for a fresh start.
- **JWT errors** → ensure `JWT_SECRET` is set and `Authorization` header format is `Bearer <token>`.
- **CORS** → tweak `cors()` options in `src/app.ts` for your frontend origin.

---

## 📜 License

MIT — do what you will, no warranty. Please keep the author credits if you fork.

---

## 🙌 Acknowledgements

Built with ❤️ using Express, Prisma, and PostgreSQL.
