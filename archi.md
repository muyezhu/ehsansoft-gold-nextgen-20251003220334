**Prioritized tasks for the *MelliGold NextGen* project, organised by importance and the logical order in which they should be tackled. Copy-paste any row directly into Cursor AI (or GitHub issues) and it will be clear what to implement and when a ticket can be closed.**

---

## 1  Core Infrastructure & Data Layer

*(foundation - do these first)*

| Component / file(s)                                               | Prompt for Cursor AI                                                                                             | Status | ✅ Done-when                                                                                               |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------- |
| `apps/api/app/models/wallet.py`                                   | **"Unify data types: change `Wallet.user_id` to `Integer` (matching `users.id`) rather than `String`; add FK."** | ✅ | `wallets.user_id` is an `INT` FK to `users.id`; queries & joins run without casting errors.                 |
| `apps/api/app/models/*` (mixed SQLAlchemy + SQLModel)             | **"Standardise ORM layer: migrate remaining pure-SQLAlchemy models to SQLModel for uniformity."**                | ✅ | All models inherit from the same base; type hints & Pydantic schemas align; no dual-style confusion.        |
| `packages/api` (Node API)                                         | **"Remove legacy Node/Express code; archive or delete to prevent deployment confusion."**                        | ✅ | Repository no longer contains unused Node backend; CI & Docker builds shrink; only FastAPI backend remains. |
| `apps/api/config.py` + `settings.py`                              | **"Add runtime guard: if `ENVIRONMENT=='prod'` abort start-up when any secret equals default placeholder."**     | ✅ | Production containers refuse to boot with default secrets; unit test covers guard.                          |
| `scripts/create_monthly_partitions.py` + `infra/ansible/cron.yml` | **"Automate partition creation & add Prometheus alert when next-month partition missing."**                      | ✅ | New partitions exist ≥ 2 months ahead; alert fires & Grafana panel shows 'OK'.                              |
| `apps/api/app/database/chart_of_accounts.py` (new)                | **"Introduce formal `accounts` table: seed with system accounts; FK `ledger_entries.account_id`."**              | ✅ | Ledger entries enforce FK; querying balances uses chart-of-accounts, not free-form strings.                 |
| `apps/api/migrations/*_materialised_views.py`                     | **"Switch to `REFRESH MATERIALIZED VIEW CONCURRENTLY`; schedule nightly refresh."**                              | ✅ | Admin dashboard shows up-to-date figures; refresh < 1 min & never blocks OLTP queries.                      |
| Logging config & handlers                                         | **"Strip PII from logs: implement log-filter that redacts `email`, `phone`, JWT, etc."**                         | ✅ | Log lines never contain raw PII; redaction unit tests pass.                                                 |

---

## 2  Authentication & Security

*(absolutely critical; finish before public traffic)*

| Component / file(s)                      | Prompt for Cursor AI                                                                                      | Status | ✅ Done-when                                                                                 |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| `apps/web/context/useAuth.tsx` & related | **"Remove `localStorage` token storage; migrate to Auth0 cookie session (HttpOnly, Secure, SameSite)."**  | ✅ | No JS-accessible tokens; XSS cannot steal auth; Cypress test confirms token is cookie only. |
| `apps/web/*`, `apps/api/app/auth/*`      | **"Consolidate auth: **either** 100 % Auth0 NextJS SDK *or* FastAPI-centric flow; delete the other."**    | ✅ | Single source of truth; login/logout works; duplicate routes/components removed.            |
| `apps/api/app/core/security.py`          | **"If keeping Auth0 tokens, validate RS256 JWTs with JWKS; else keep HS256 but don't mix."**              | ✅ | Endpoint test with tampered signature fails; valid token succeeds.                          |
| `apps/api/app/dependencies/auth.py`      | **"Add `Depends(require_verified_email_and_mfa)` for high-risk ops (withdraw, change 2FA)."**             | ✅ | Attempting a withdrawal without verified email or active MFA returns HTTP 403.              |
| `apps/api/app/api/api_v1/*`              | **"Default-secure all routers: set `dependencies=[Depends(current_active_user)]` on router level."**      | ✅ | Curl without token to any private route ⇒ HTTP 401; integration test passes.                |
| `apps/api/app/services/webhooks.py`      | **"Verify HMAC signatures for SumSub & Zarinpal webhooks; reject unsigned or bad sig."**                  | ✅ | Replay attack with wrong sig gets HTTP 403; signed event processes once.                    |
| `apps/api/app/middleware/rate_limit.py`  | **"Tune Redis rate-limit thresholds for production traffic; add allow-list for admin IP/health-checks."** | ✅ | Load-test shows no false positives; abuse attempts throttled.                               |
| Global `logging` filter                  | **"Sanitise logs: ensure access tokens and PII never appear; add pytest to assert."**                     | ✅ | Redaction test passes; manual tail shows masked strings.                                    |

---

## 3  Financial Core & Business Logic

| Component / file(s)                                             | Prompt for Cursor AI                                                                                | Status | ✅ Done-when                                                                                      |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------ |
| Services handling **deposit**, **withdraw**, **trade**, **fee** | **"Audit coverage: every money movement must create balanced `ledger_entries` (double-entry)."**    | ✅ | End-to-end tests show Σ entries per `transaction_id` = 0 for all flows.                          |
| `apps/api/app/services/fees.py` (new)                           | **"Implement configurable fee schedule (% or flat); write helper to add fee ledger lines."**        | ✅ | Changing `TRADE_FEE_BPS` in config immediately affects new trades; fee revenue account credited. |
| `apps/api/app/utils/money.py`                                   | **"Add `quantise_amount()` util to standardise rounding per currency; enforce everywhere."**        | ✅ | Decimal rounding mismatches eliminated; regression test for 0.1 + 0.2 scenario passes.           |
| `apps/api/app/services/idempotency.py` (new)                    | **"Add idempotency-key support for deposit & withdraw create; duplicate key returns same result."** | ✅ | Re-POST with same idempotency key returns 200 + original JSON; no double debit.                  |
| `risk_engine/` (new micro-service or module)                    | **"Implement fraud-rule engine: trigger alert when volume ×10 usual or > threshold/day."**          | ✅ | Simulated large withdrawal raises `risk_flag`; admin sees banner & must approve.                 |

---

## 4  API & Integration

| Component / file(s)                          | Prompt for Cursor AI                                                                        | Status | ✅ Done-when                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------- |
| `apps/api/app/api/api_v1/routers/*`          | **"Enforce pagination: add `limit` (≤ 100) & `cursor` on all list endpoints; default 20."** | ✅ | Large query returns max 100 rows; next-cursor works; tests cover pagination.                 |
| `apps/api/app/services/price.py`             | **"Cache FX & gold price results in Redis for 5 s; fail-over to 2°/3° provider on error."** | ✅ | Outage of primary API triggers secondary without user impact; Prometheus counter increments. |
| `apps/api/docs/` (new)                       | **"Generate ReDoc site & Postman collection; write dev-guide with auth how-to."**           | ✅ | Docs site deploys on `/developers`; collection downloadable; onboarding time ↓.              |
| `apps/api/app/services/outgoing_webhooks.py` | **"Queue outgoing webhooks with retry/backoff; add dead-letter log."**                      | ✅ | Unreachable endpoint retried 5×, then stored in DLQ; admin can replay.                       |
| Router versioning                            | **"Stub `/api/v2` module with same spec to prepare for future breaking changes."**          | ✅ | v1 & v2 routes coexist behind feature flag; CI passes.                                       |

---

## 5  User Experience & Frontend Implementation

| Component / file(s)               | Prompt for Cursor AI                                                                            | Status | ✅ Done-when                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------- |
| `apps/web/src/*` duplicates       | **"Delete duplicate `src/` tree; keep single Next.js `app/` directory."**                       | ✅ | Build size shrinks; only one set of pages; import paths compile.                  |
| `apps/web/context/useAuth.tsx`    | **"Remove custom auth context once cookie-based session live."**                                | ✅ | No `useAuth` provider; pages read user via Auth0 `useUser()` or API `/me`.        |
| Global components                 | **"Audit legacy components; migrate to Shadcn UI equivalents; unify Tailwind colour palette."** | ✅ | Design audit passes; no mixed button styles; Storybook shows one design language. |
| Each route segment                | **"Add `loading.tsx` skeletons & `error.tsx` boundaries for smoother UX."**                     | ✅ | Lighthouse CLS improves; navigating dashboard shows skeleton instead of blank.    |
| Modals performing destructive ops | **"Add confirmation dialog with explicit wording, red button, ESC cancel."**                    | ✅ | Accidentally clicking 'Delete' prompts confirm; Cypress test verifies.            |
| Cross-browser QA checklist        | **"Fix 100 vh Safari bug; verify Firefox / Edge rendering."**                                   | 🔴 | Screenshots across browsers look identical; BrowserStack run green.               |
| `next-pwa` setup                  | **"Enable PWA (service-worker + offline assets + install prompt)."**                            | 🔴 | Chrome 'Add to Home Screen' enabled; offline mode still shows cached dashboard.   |

---

## 6  Admin & Operations Features

| Component / file(s)                                  | Prompt for Cursor AI                                                                       | Status | ✅ Done-when                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------ | -------------------------------------------------------------------------- |
| `apps/api/app/dependencies/admin.py` + admin routers | **"Harden admin APIs: require role=admin on every `/admin/*` route."**                     | ✅ | Attempt by non-admin gets HTTP 403; Playwright admin-access test green. |
| `apps/web/app/admin/**`                              | **"Add confirmation modals & descriptive tooltips for risky actions."**                    | ✅ | Deleting a user shows warning incl. username; tooltip explains permission. |
| `apps/api/app/health.py` + Admin UI banner           | **"Expose aggregated service health & display red banner if any check fails."**            | ✅ | Simulated Redis down ➔ banner shows; clears when back up.                  |
| Prometheus `custom_metrics.py`                       | **"Export business KPIs (txn volume, failed logins); create alert if volume=0 > 10 min."** | ✅ | Admin dashboard panel live; alert tested.                                  |
| Docs `runbooks/disaster-recovery.md`                 | **"Write DR runbook & schedule quarterly restore drill."**                                 | 🔴 | Drill #1 passes; RTO < 30 min; post-mortem stored.                         |

---

## 7  DevOps & Deployment

| Component / file(s)                                      | Prompt for Cursor AI                                                                   | Status | ✅ Done-when                                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------- |
| `.github/workflows/*`, prod env                          | **"Assert non-default secrets; fail CI deploy if any secret value == placeholder."**   | ✅ | CI gate blocks mis-configured env; staging deploy succeeds with real secrets.     |
| `infra/k8s/api-deployment.yaml` (or docker-compose prod) | **"Plan WebSocket hosting: enable sticky sessions or use Redis pub/sub broadcaster."** | ✅ | 500 concurrent websocket users sustain updates < 1 s lag.                         |
| `prometheus/alert_rules.yml`                             | **"Define alerts: 5xx rate > 2 %, DB CPU > 80 % 5 m, backup age > 24 h."**             | 🔄 | Firing test alerts reach Slack/PagerDuty; runbook links attached.                 |
| `backup/restore_test.sh`                                 | **"Automate nightly restore on staging to validate backups."**                         | 🔴 | Cron-restore completes without error; diff checksum matches prod.                 |
| `docker-compose.logging.yml`                             | **"Ship container logs to ELK; set retention 30–90 d; mask sensitive fields."**        | 🔴 | Kibana shows structured logs; query on `trace_id` traces request across services. |
| `sigstore.yaml`                                          | **"Enforce image signature verification in prod pull policy."**                        | 🔴 | Unsigned image deploy fails; signed image passes; policy YAML committed.          |

---

## 8  Testing & Quality Assurance

| Component / file(s)                | Prompt for Cursor AI                                                                        | Status | ✅ Done-when                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------ |
| `apps/web/__tests__/*`             | **"Add RTL + Vitest unit tests for critical forms/components (TradeForm, PhoneOTP…)."**     | 🔄 | Coverage > 85 %; failing validation shows correct errors.    |
| `tests/backend/test_edge_cases.py` | **"Add rounding, extreme-value & failure-injection tests (simulate DB error rollback)."**   | 🔄 | All new tests green; deadlock + rollback case passes.        |
| `locust/` (new)                    | **"Script load test: 1 k concurrent users trading; capture 95p latency < 300 ms."**         | 🔴 | Report attached; any > threshold latencies fixed.            |
| Security CI                        | **"Integrate OWASP ZAP full scan on staging nightly; fail build on new high-risk alerts."** | 🔴 | Dashboard shows 0 critical vulnerabilities; alert otherwise. |
| `scripts/generate_dummy_data.py`   | **"Generate 1 k users + 10 k txns for manual QA & demo."**                                  | 🔄 | Staging seeded; dashboard performance acceptable.            |

---

## 9  Compliance & Regulatory

| Component / file(s)                                | Prompt for Cursor AI                                                                             | Status | ✅ Done-when                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------ |
| `apps/web/app/account/delete/page.tsx` + API route | **"Implement user 'Delete my account' flow with anonymisation per GDPR."**                       | 🔄 | User receives confirmation email; personal data wiped; ledger remains de-identified. |
| `risk_engine/rules/*.py`                           | **"Add AML rules: flag tx > €10 k or abnormal behaviour; store report for compliance officer."** | 🔴 | Rule triggers in test; admin can mark as reviewed.                                   |
| `reports/monthly_regulatory.py`                    | **"Generate CSV of large transactions & KYC status per authority spec."**                        | 🔄 | File passes schema validation; sample delivered to regulator's sandbox.              |
| `users` table                                      | **"Add `tos_version_accepted`, `privacy_version_accepted`, `accepted_at` columns."**             | 🔄 | Signup stores version + timestamp; updating ToS forces re-accept.                    |
| `docs/compliance_matrix.md`                        | **"Create matrix: jurisdiction × requirement → feature mapping; keep updated."**                 | 🔴 | Auditor review passes; new country rows added when expanding markets.                |

---

## 10  Performance & Scalability

| Component / file(s)              | Prompt for Cursor AI                                                                             | Status | ✅ Done-when                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------ | ------ | ----------------------------------------------------------------------- |
| Redis / Kafka scaling            | **"Benchmark WebSocket price feed; if > N clients, move to Redis pub/sub broadcaster."**         | ✅ | 2 k clients receive ≤ 1 s latency; CPU < 70 %.                          |
| `apps/api/app/utils/cache.py`    | **"Cache `/price` endpoint 5 s in Redis; add CDN edge header `s-maxage=5`."**                    | ✅ | Repeated hits within 5 s serve cached; origin QPS ↓.                    |
| Postgres indexes                 | **"Run `EXPLAIN ANALYSE` on heavy queries; add composite idx `(user_id, created_at)` on txns."** | ✅ | Average tx history query < 50 ms for 1 M rows.                          |
| `refresh_mat_views.sh`           | **"Use `REFRESH … CONCURRENTLY`; schedule off-peak; monitor duration."**                         | ✅ | Refresh ≤ 30 s; no lock waits detected.                                 |
| `apps/api/app/ext_services/*.py` | **"Wrap external API calls in circuit-breaker (backoff, open > 5 failures)."**                   | ✅ | Simulated outage returns graceful error; system recovers automatically. |

---

## 11  Documentation & Knowledge Management

| Component / file(s)        | Prompt for Cursor AI                                                                            | Status | ✅ Done-when                                                           |
| -------------------------- | ----------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------- |
| Markdown docs              | **"Update all auth-flow docs to match chosen consolidated path; remove obsolete sections."**    | 🔄 | Onboarding guide leads dev from clone → login flow without mismatch.  |
| `apps/docs` site           | **"Consolidate docs into Docusaurus/Next site; add search & versioning."**                      | ✅ | Docs accessible at `/docs`; search returns results across all topics. |
| `docs/onboarding.md` (new) | **"Write 1-page dev onboarding: setup, coding guidelines, secure-coding checklist."**           | 🔄 | New hire completes setup in < 30 min following doc.                   |
| Code comments              | **"Add explanatory docstrings to non-obvious algorithms (partition router, ledger balancer)."** | 🔄 | Pydoc passes; Sphinx autogenerated docs include new sections.         |
| Post-mortem template       | **"Create `infra/postmortem_template.md`; add runbook link in Alertmanager."**                  | 🔴 | First incident uses template; retrospective stored in repo.           |

---
