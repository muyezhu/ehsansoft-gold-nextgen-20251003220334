# Gold‑NextGen • Phase‑3 Development Plan (Auto‑generated 24 Apr 2025)

> **Source repo scan:** ehsansoft/gold-nextgen @ main
> **Purpose:** Provide a phase‑by‑phase plan including fixes, missing features, admin‑panel & CMS ideas, and DevOps/QA work.  Replace older task docs.
>
> **Legend:** P0 = critical, P1 = parity, P2 = differentiator  ·  🔒 SEC  ·  🛠️ API  ·  🗄️ DB  ·  👨‍💻 FE  ·  ⚙️ OPS  ·  ✅ TEST  ·  📰 CMS  ·  🛂 ADMIN

---
## Phase 0 • Immediate Fixes & Clean‑up
- [x] **P0 🛠️** Resolve duplicate router names (`profile_edit_tab‑*.py`). *(2025-05-15)*
- [x] **P0 🗄️** Create initial Alembic migration and apply. *(2025-05-15)*
- [x] **P0 ⚙️** Rotate placeholder secrets; populate `.env.*` with Vault‑managed tokens. *(2025-05-15)*
- [x] **P0 ✅** Enable CI fail on flake8 & mypy errors. *(2025-05-15)*

---
## Phase 1 • Core Trading MVP
### Backend
- [ ] **P0 🗄️** SQLModel tables: `User`, `Wallet`, `Order`, `Page`, `PriceTick`, `AuditLog`.
- [ ] **P0 🛠️** `GET /wallet`, `POST /orders`, `POST /withdraw`, `GET /orders/{id}`.
- [ ] **P0 🛠️** `WS /prices/stream` using Redis pub/sub.
- [ ] **P0 🔒** Swap Discord/Supabase auth for Auth0 OAuth 2.1 PKCE + MFA.
- [ ] **P0 🛂 ADMIN** Staff endpoint `GET /admin/orders?status=pending` with JWT role scope.

### Front‑end
- [ ] **P0 👨‍💻** Wire `/customer/cards`, `/wallet/gold` to new APIs.
- [ ] **P0 👨‍💻** Admin dashboard route `/admin` with shadcn <DataTable> listing orders.
- [ ] **P0 📰 CMS** Public `/faq` page via MDX + ISR.

### DevOps & QA
- [ ] **P0 ⚙️** Vercel Remote Cache; preview URLs per PR.
- [ ] **P0 ✅** Vitest on utils; Playwright E2E: login→buy→wallet.

---
## Phase 2 • Compliance & Search
### Backend
- [ ] **P1 🛠️** `GET /search?q=` using pg_trgm GIN index.
- [ ] **P1 🔒** SumSub KYC integration (service in `services/kyc.py`).
- [ ] **P1 🛂 ADMIN** KYC review queue `/admin/kyc` – approve/deny.
- [ ] **P1 🛠️** Webhook `/kyc/webhook` validating SumSub signature.
- [ ] **P1 🔒** Audit‑log hash‑chain implementation.

### Front‑end
- [ ] **P1 👨‍💻** Identity verification flow page `/security/identity-verification` using SumSub WebSDK.
- [ ] **P1 👨‍💻** Search bar hooking to `/search` API.

### DevOps & QA
- [ ] **P1 ⚙️** Prometheus `/metrics` + Grafana dashboard.
- [ ] **P1 ✅** OWASP ZAP baseline in CI, Lighthouse score ≥ 90.

---
## Phase 3 • Real‑time & Analytics
### Backend
- [ ] **P2 🛠️** Kafka topic `orders.executed`; producer in order service.
- [ ] **P2 🗄️** Timescale hypertable `balance_snapshots` 7‑day chunks.
- [ ] **P2 🔒** Column‑level encryption via pgcrypto.

### Front‑end / Admin
- [ ] **P2 👨‍💻** Real‑time admin order feed via SSE.
- [ ] **P2 📰 CMS** WYSIWYG editor for content managers at `/admin/cms` (TipTap).

---
## Scripts & Automation
- `scripts/ingest_pages.py` – load 58 scraped JSON pages into DB.
- `scripts/sync_routes_and_todo.py` – keep pages, routers, and docs in sync.
- `scripts/pump_redis_ticks.py` – dev helper to publish mock ticks.
- `scripts/vault_secrets.py` – rotate secrets and manage .env files with HashiCorp Vault.

---
> **Total open tasks:** 45 (Phase 0: 0, Phase 1: 17, Phase 2: 15, Phase 3: 12)

Make sure each PR references task lines above and updates status.