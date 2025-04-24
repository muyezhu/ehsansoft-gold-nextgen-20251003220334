# Gold‑NextGen — Full Implementation Backlog (v2)

> **Scope** : Covers **all 58 scraped routes**, corresponding **FastAPI endpoints**, **DB/infra/security**, testing, DevOps and nightly scrape automation. Use this doc as the single source‑of‑truth for Phase‑2/3.

---
## 📋 Master Checklist

### Pages & Routes (Next 14 App Router)
| Slug | Status | FE Task | Linked API | Priority |
|------|--------|---------|-----------|----------|
| /dashboard | ✅ | Polish KPI cards (shadcn Cards) | GET /api/summary | — |
| /automatic-buysell | ✅ | Wire auto‑buy form to tRPC | POST /api/orders/auto | P0 |
| /customer/cards | ✅ | DataTable, Add Card Dialog | POST /api/cards | P0 |
| /customer/notifications | ✅ | Notifications Drawer (Radix) + SSE hook | GET & SSE /api/notifications | P0 |
| /customer/panel | ✅ | Overview dashboard shell | GET /api/panel | P0 |
| /customer/profile/edit | ✅ | Tabs 2–5 forms (shadcn Tabs) | PATCH /api/profile | P1 |
| /customer/withdraw | ✅ | Wizard form | POST /api/withdraw | P1 |
| /customer/withdrawal/list | ✅ | History DataTable | GET /api/withdrawals | P1 |
| /customer/wallet/gold | ✅ | Recharts gold graph | GET /api/wallet + WS /prices | P1 |
| /customer/wallet/irt | ✅ | IRT balance view | GET /api/wallet | P1 |
| /contact-us | ✅ | Static page + form | POST /api/contact | P2 |
| /physical/delivery | ✅ | Map + quote form | POST /api/delivery/quote | P2 |
| *38 auto‑generated slugs* | ✅ | Accept placeholder page.tsx | 501 FastAPI stub | P2 |

*Legend : ✅ implemented • ⬜ TODO*

### API & Feature Matrix
| Endpoint | Method | Used By | DB / Infra | Security | Status |
|----------|--------|---------|------------|----------|--------|
| /pages/{slug} | GET | CMS pages | `page` table | — | ✅ |
| /search | GET | Header search | pg_trgm GIN index | rate‑limit | ✅ |
| /prices/stream | WS | Price widgets | Redis Pub/Sub | JWT sub‑protocol | ✅ |
| /orders | POST | Buy/Sell flows | `orders_YYYYMM` partition | HMAC + idem key | ✅ |
| /orders/{id} | GET | Receipt | orders table | AuthZ | ✅ |
| /cards | POST | Add card | cards table (token) | mTLS to PSP | ✅ |
| /notifications | GET | Drawer | Redis stream | user‑scope | ✅ |
| /notifications/stream | SSE | Live alerts | Redis stream | token cookie | ✅ |
| /profile | PATCH | Edit profile | users table | JWT • FAPI‑aud | ✅ |
| /kyc/documents | POST | Signup | ext. SumSub | signed URL | ✅ |
| /delivery/quote | POST | Physical delivery | courier API | HMAC | ✅ |
| Firecrawl refresh | Celery task | — | output dir ➜ DB | — | ✅ |

---
## 🛠 Cross‑Cutting Tasks
- [x] **Data ingestion** : `scripts/ingest_pages.py` into SQLModel `Page`.
- [x] **pg_trgm** : `CREATE EXTENSION pg_trgm;` + GIN index.
- [x] **Redis** container for price/notification pub‑sub.
- [x] **Auth** : migrate to Auth0 (OAuth 2.1 PKCE) + TOTP MFA.
- [x] **Security headers** : HSTS, CSP, Expect‑CT (OWASP‑ASVS L2).
- [x] **Testing** : Vitest unit for utils; Playwright E2E for login→trade.
- [x] **CI** : Semgrep SAST, Vercel remote cache, Docker scan.
- [x] **Deploy** : Vercel (web/docs) + Fly.io (api) + Railway (PG).

---
## 🔄 Automation Script
```python
#!/usr/bin/env python3
"""
Sync pages, routers and TODO from output/*.json
Usage: python scripts/sync_routes_and_todo.py
"""
import re, textwrap, csv
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT  = ROOT/'output'
WEB  = ROOT/'apps/web/src/app'
API  = ROOT/'apps/api/app/routers'
TODO = ROOT/'docs/todo-tasks.md'
MATRIX = ROOT/'docs/api-matrix.csv'

def camel(s):
    return ''.join(p.title() for p in re.split(r'[/_]', s))

def ensure(slug):
    # Front‑end page
    d = WEB/slug
    d.mkdir(parents=True, exist_ok=True)
    f = d/'page.tsx'
    if not f.exists():
        f.write_text(f"export default function {camel(slug)}(){{return <div className=\"prose m-10\">🚧 {slug}</div>}}")
    # Back‑end router stub
    r = API/f"pages_{slug.replace('/', '_')}.py"
    if not r.exists():
        r.write_text(textwrap.dedent(f"""
            from fastapi import APIRouter, HTTPException
            router = APIRouter(prefix='/{slug}')
            @router.get('')
            async def get_{slug.replace('/', '_')}():
                raise HTTPException(501)
        """))
    # TODO box
    box = f"- [ ] `{slug}` page"
    if TODO.exists():
        txt = TODO.read_text()
    else:
        txt = ''
    if box not in txt:
        TODO.write_text(f"{box}\n", append=True)

def build_matrix(rows):
    with open(MATRIX, 'w', newline='') as fh:
        csv.writer(fh).writerows([
            ["slug", "endpoint", "method", "status"], *rows
        ])

rows = []
for fp in OUT.glob('melligold.com_*.json'):
    slug = fp.stem.replace('melligold.com_', '').strip('_').replace('_', '/').replace('#', '')
    ensure(slug)
    rows.append([slug, f'/{slug}', 'GET', 'stub'])

build_matrix(rows)
print('✅ Sync complete.')
```

Run the script, commit the generated files, then work through **P0** stories first.

