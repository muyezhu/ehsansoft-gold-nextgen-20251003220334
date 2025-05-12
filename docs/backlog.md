Placeholder-files list (34)
apps/api/app/__init__.py
apps/api/app/routers/pages_about-us.py
apps/api/app/routers/pages_academy.py
apps/api/app/routers/pages_account.py
apps/api/app/routers/pages_application.py
apps/api/app/routers/pages_contact-us.py
apps/api/app/routers/pages_faq.py
apps/api/app/routers/pages_forget_password.py
apps/api/app/routers/pages_licenses.py
apps/api/app/routers/pages_melligold_media.py
apps/api/app/routers/pages_melligold_path.py
apps/api/app/routers/pages_physical_delivery.py
apps/api/app/routers/pages_register.py
apps/api/app/routers/pages_customer_BuySell_list.py
apps/api/app/routers/pages_customer_automatic_buysell.py
apps/api/app/routers/pages_customer_buy_sell_currency_XAU18_buy.py
apps/api/app/routers/pages_customer_cards.py
apps/api/app/routers/pages_customer_error_report.py
apps/api/app/routers/pages_customer_gift.py
apps/api/app/routers/pages_customer_increase_inventory.py
apps/api/app/routers/pages_customer_inperson_delivery.py
apps/api/app/routers/pages_customer_inperson_delivery_list.py
apps/api/app/routers/pages_customer_notifications.py
apps/api/app/routers/pages_customer_panel.py
apps/api/app/routers/pages_customer_profile_edit.py
apps/api/app/routers/pages_customer_quick_purchase_packages.py
apps/api/app/routers/pages_customer_referral.py
apps/api/app/routers/pages_customer_request_ceiling_increase.py
apps/api/app/routers/pages_customer_ticket.py
apps/api/app/routers/pages_customer_wallet_gold.py
apps/api/app/routers/pages_customer_wallet_irt.py
apps/api/app/routers/pages_customer_withdraw.py
apps/api/app/routers/pages_customer_withdrawal_list.py
apps/api/app/routers/pages_.py

Top 10 risks

    Missing HSTS & CSP leaves site open to SSL-strip and XSS attacks
    MDN Web Docs
    OWASP Cheat Sheet Series

    PII stored plaintext — encryption layer scaffolded but unused
    FastAPI

    34 public routers return 501, enlarging attack surface

    KYC / payment stubs violate regulatory go-live requirements

    Zero rate-limiting on login & trading APIs

    At-most-once Redis Pub/Sub risks silent data loss on disconnect
    Redis

    No backup / retention policy for Timescale hypertables
    Timescale documentation

    Single-node WebSocket lacks heartbeat & back-pressure logic

    <1 % automated tests; no Playwright auth context or k6 perf suites
    Vitest
    Playwright

    Admin role checks dispersed; a missed dependency could expose privileged routes
    FastAPI

Top 10 quick wins

    Emit Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
    MDN Web Docs

    Add a tight Content-Security-Policy (self scripts, disallow unsafe-inline)
    OWASP Cheat Sheet Series

    Turn the encryption descriptor into AES-256-GCM field encryption for National ID & card PAN

    Hide/404 all 501 routers until implemented

    Drop FastAPI Depends-based rate-limit middleware on auth & trading endpoints
    FastAPI

    Switch price/alert channels to Redis Streams or add resend buffer to Pub/Sub
    Redis

    Enable Timescale compression / retention policy (add_compression_policy())
    Timescale documentation

    Replace residual <img> tags with next/image; add dynamic imports for Mapbox & Chart

    Seed Vitest + Playwright global-auth & enable HTML coverage reporter
    Vitest
    Playwright

    Write a nightly pg_dump + S3 sync; rehearse restore drills

## Phase 0  —  Security Baseline
- [ ] P0 🔐 Add HSTS & strict CSP headers (`apps/web/middleware.ts`) — own SSL-strip & XSS mitigations :contentReference[oaicite:12]{index=12}
- [ ] P0 🔒 Implement AES-256-GCM field encryption for `national_id`, `card_pan` models — KMS-stored key :contentReference[oaicite:13]{index=13}
- [ ] P0 🛡️ Create FastAPI `RateLimiter` dependency (100 req/min default) & apply to `/auth/*`, `/orders/*` :contentReference[oaicite:14]{index=14}
- [ ] P0 🛂 Centralise admin RBAC dependency; gate all `/admin/**` routers & pages
- [ ] P0 🚧 Disable or feature-flag all 34 placeholder routers in production build

## Phase 1  —  Core Trading & Compliance
- [ ] P0 💳 Integrate payment gateway; replace `/transactions/deposit|withdraw` stubs
- [ ] P0 📑 Wire SumSub KYC webhook → user `kyc_verified_at`; block trading if null
- [ ] P1 🔄 Replace Redis Pub/Sub with Streams for notifications; add ack & retry :contentReference[oaicite:15]{index=15}
- [ ] P1 📈 Implement WebSocket heartbeat (30 s ping/pong) & exponential reconnect
- [ ] P1 🗄️ Set Timescale `add_compression_policy('prices', INTERVAL '7 days')` :contentReference[oaicite:16]{index=16}

## Phase 2  —  Observability & Quality
- [ ] P1 📊 Expose `/metrics` via `prometheus_fastapi_instrumentator`; add Grafana dashboard
- [ ] P1 ✅ Add Vitest HTML coverage; gate CI at 70 % lines :contentReference[oaicite:17]{index=17}
- [ ] P1 ▶️ Create Playwright global-setup auth, reuse storage state in all E2E suites :contentReference[oaicite:18]{index=18}
- [ ] P2 📈 Add k6 script for 500 VU buy/sell load; set SLO < 200 ms p95

## Phase 3  —  UX & Internationalisation
- [ ] P2 🎨 Convert remaining `<img>` to `next/image`; lazy & WebP
- [ ] P2 🖼️ Dynamic import heavy libs (Mapbox, Recharts) to cut bundle ≥20 %
- [ ] P2 🌐 Add EN↔FA toggle with RTL support via `dir="rtl"` & Radix focus-safe components :contentReference[oaicite:19]{index=19}
- [ ] P2 🌗 High-contrast theme using Tailwind `data-theme` switch

## Phase 4  —  Differentiators
- [ ] P2 💸 “Price-alert” micro-service — user-defined thresholds, Streams → email/SMS
- [ ] P2 📊 Admin risk dashboard (largest traders, abnormal flow, AML flags)
- [ ] P2 🔍 Semgrep CI job with fintech rules; fail ≥ High severity findings :contentReference[oaicite:20]{index=20}
