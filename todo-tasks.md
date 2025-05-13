
## 🟥 Authentication & Account Security (critical)


| `apps/api/app/core/security.py`                     | **“Refactor `get_current_user`: ① read `NEXTAUTH_SECRET` from env, ② `jwt.decode(token, secret, algorithms=['HS256'])`, ③ verify `exp`, ④ fetch user from DB, ⑤ raise `HTTP_401` on failure.”**                          | Calling any FastAPI route with an invalid/expired JWT returns 401.   |
| `apps/web/pages/api/auth/[...nextauth].ts`          | **“Add 2-factor stage: after primary credential callback, if `user.twoFactorEnabled`, store `userIdPending2FA` in session and redirect to `/auth/otp`. On final callback verify OTP via `otplib`, then issue session.”** | User who enabled 2FA is challenged for OTP; wrong code blocks login. |
| `apps/web/pages/auth/otp.tsx` *(new)*               | **“Create OTP verify page: form with six-digit input, POST to `/api/auth/2fa/verify`, show red error on 400.”**                                                                                                          | Successful OTP redirects to dashboard; wrong OTP shows error.        |
| `apps/api/app/routers/auth.py`                      | **“Decorate `login` & `register` with SlowAPI rate-limit: `@limiter.limit('5/minute')`.”**                                                                                                                               | Sixth login attempt in one minute receives HTTP 429.                 |
| `apps/web/pages/api/auth/password-reset.ts` *(new)* | **“Implement password-reset: ① generate UUID token row, ② email user via SendGrid template, ③ GET with token renders new password form, ④ update hash with `bcrypt`.”**                                                  | Email arrives; resetting password logs in with new hash.             |

---

## 🟥 KYC / AML Compliance

| `apps/web/app/security/identity-verification/page.tsx` | **“Mount SumSub WebSDK: fetch token from `/api/kyc/token` via SWR, pass to `new window.SUMSUB.Verifier({...})`, handle `onMessage=({type}) ⇒ if type==='onApplicantApproved' router.push('/dashboard')`.”** | After successful verification user’s dashboard shows “Verified” badge.     |
| `apps/api/app/routers/kyc.py` *(webhook)*              | **“Inside webhook, on `reviewResult.completed`, start DB transaction → 1) update KYCVerification row status APPROVED, 2) set `users.has_completed_kyc = true` (Prisma), 3) commit.”**                       | GET `/kyc/status` returns `{status:'APPROVED'}` minutes after SumSub flow. |
| `apps/web/app/admin/kyc/page.tsx`                      | **“Replace mock array with `useSWR('/api/v1/kyc?status=PENDING')`; add search textbox (debounced 400 ms) and Approve/Reject buttons that PATCH `/api/v1/kyc/{id}`.”**                                       | Admin sees live pending queue; clicking Approve flips row to Approved.     |

---

## 🟥 Trading Engine & Wallet Integrity

| `apps/web/app/api/trading/order/route.ts` *(new)* | **“Create Next13 route handler: extract JWT via `getToken`, POST `{type, amount}` to `${process.env.API_URL}/orders` with `Authorization: Bearer ${token}`; return JSON.”** | Front-end buy button shows toast “Order placed” and wallet updates. |
| `apps/api/app/services/wallet.py`                 | **“Wrap debit+credit in `async with db.transaction():` using Prisma `$transaction([...])`; raise custom `InsufficientFundsError`.”**                                        | Concurrency test deducts balance *once* despite two parallel buys.  |
| `apps/api/app/services/ledger.py` *(new)*         | **“Create `ledger_entries` table and helper `post_entry(account:str, amount:Decimal, tx_id:int)`; on every wallet mutation insert two balancing rows (debit+credit).”**     | SQL query `SELECT SUM(amount) FROM ledger_entries` equals 0.        |
| `apps/api/app/utils/pricing.py`                   | **“Implement dual feed: call primary REST; if stale >60 s or 4xx, fallback to secondary; raise `PriceUnavailable` if none.”**                                               | Killing primary feed still shows prices from backup source.         |
| `apps/api/app/routers/orders.py`                  | **“Before updating wallets call `await db.execute('SELECT pg_advisory_xact_lock($1)', user_id)` to serialise per-user.”**                                                   | Running two SELLs concurrently only decrements balance once.        |

---

## 🟥 Deposits, Withdrawals & Fees

| `apps/api/app/routers/deposits.py` *(new)* | **“POST `/deposit-requests` → create row status=PENDING; admin PATCH `/deposit-requests/{id}` status APPROVED credits IRR wallet.”** | Deposit appears in admin queue then credits user after approval.          |
| `apps/api/app/routers/withdrawals.py`      | **“POST `/withdrawals`: validate KYC + `balance ≥ amount`; freeze funds; admin PATCH `PAID` finalises (debit balance).”**            | User sees withdrawal PENDING; admin marks paid; wallet balance now lower. |
| `apps/api/app/services/fees.py` *(new)*    | **“On order settlement, compute `fee = 0.002 * gross_value`; credit `platform_income` ledger account.”**                             | Daily fee total query returns non-zero after test orders.                 |

---

## 🟧 Dashboard Persistence & Admin UX

| `prisma/schema.prisma`                         | **“Add `model UserDashboardSettings { id String @id @default(cuid()) user   User   @relation(fields:[userId], references:[id]) userId String @unique widgets Json }`.”** | Migration succeeds; new table exists.                     |                                                 |
| `apps/web/app/api/dashboard/settings/route.ts` | **“GET: read UserDashboardSettings.widgets; POST: `upsert` new JSON; respond 200.”**                                                                                     | Layout persists after logout + different browser.         |                                                 |
| `apps/web/app/admin/users/page.tsx`            | **“Swap mock array for SWR call to `/api/admin/users?search=&page=1&per=50`; add Input debounce 300 ms; implement server-side cursor pagination.”**                      | Admin searches 10 000 users list in <300 ms.              |                                                 |
| `apps/web/src/components/Toast.tsx` *(new)*    | \*\*“Create React context `ToastProvider`; export \`useToast().success                                                                                                   | error\`; patch all fetch wrappers to display errors.”\*\* | Failed network call surfaces red toast message. |

---

## 🟧 Observability & DevOps

| `apps/api/main.py`         | **“Add `from prometheus_fastapi_instrumentator import Instrumentator`; then `Instrumentator().instrument(app).expose(app)`.”**                                              | `GET /metrics` shows default request histogram.          |
| `.github/workflows/ci.yml` | **“Add jobs: `pytest -q`, `playwright test`, `pnpm run lint`, `docker build`, `docker scan --severity high`, then build\&push `ghcr.io/melligold/api:${{ github.sha }}`.”** | CI pipeline green; SBOM + scan artifacts uploaded.       |
| `docker-compose.prod.yml`  | **“Define services web (Next 15), api (gunicorn + uvicorn), db (postgres:16-alpine), redis, prometheus, grafana; add healthchecks.”**                                       | `docker compose up -d` starts and all healthchecks pass. |

---

## 🟥 Dependency & Supply-Chain Hygiene

| **root `package.json`**     | **“Set `next`, `react`, `react-dom` to `^15.3.0` & `^18.2.0`; move `prettier`, `eslint`, `vitest`, `@types/*` to `devDependencies`; add `\"audit\": \"pnpm audit --audit-level=high\"` script.”** | `pnpm ls react` shows 18.2 once; `pnpm audit` returns 0 High. |
| **every `package.json`**    | **“Replace duplicate libs with `\"workspace:^\"` (next, tailwind-merge, clsx, lucide-react, prisma); delete unused deps `faker` and `lodash-es`.”**                                               | `pnpm why lucide-react` shows one version total.              |
| `.github/dependabot.yml`    | **“Configure weekly security updates for `npm`, `pip`, `docker`.”**                                                                                                                               | Dependabot opens first PR next run.                           |
| `.github/workflows/zap.yml` | **“Run `zaproxy/action-full-scan@v0.9.0` against preview URL; fail PR on High alerts.”**                                                                                                          | PR blocked on new High DAST findings.                         |
| `Dockerfile` (web & api)    | **“COPY --chown=node . . && USER node`to drop root; add`npm ci --production`; set `NODE\_ENV=production\`.”**                                                                                     | `docker scout cves` shows 0 Critical/High after build.        |

---

## 🟧 Disaster Recovery & Back-ups

| `infra/ansible/backup.yml` | **“Create playbook: enable WAL archiving to S3 via `wal-g`; nightly `wal-g backup-push`; verify last backup success.”** | Restore drill recovers to specific timestamp. |
| `Prometheus/rules.yml`     | **“Alert if `pg_last_wal_replay_lag_bytes > 0` for 10 min.”**                                                           | Broken replication triggers PagerDuty.        |

---

## 🟨 Accessibility, i18n, Performance Polish

| `tailwind.config.js`    | **“Add `const { createRtlPlugin } = require('tailwindcss-rtl'); module.exports.plugins.push(createRtlPlugin());`.”** | Admin UI renders correctly in RTL.                   |
| `lighthouse.config.cjs` | **“Set JS budget 300 kB, LCP ≤2.5 s; add to CI with `pnpm dlx lhci autorun`.”**                                      | CI fails if bundle grows above budget.               |
| `i18n/config.ts`        | **“Integrate `next-i18next`; move Persian strings to `public/locales/fa/common.json`; export `t` hook.”**            | Switching locale toggles Farsi ↔ English everywhere. |

---

## 🟨 SBOM, Signing & SBOM

| `.github/workflows/sbom.yml`     | **“Add `CycloneDX Node Generate SBOM` action after `pnpm ci`; upload artifact.”**                                     | SBOM artifact appears in Actions tab. |
| `.github/workflows/sigstore.yml` | **“Sign pushed container images with `cosign sign --key env://COSIGN_KEY ghcr.io/melligold/api:${{ github.sha }}`.”** | `cosign verify` on image passes.      |
