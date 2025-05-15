"""
Synchronise pages and TODO list with scraped JSON files.
Run:  python scripts/sync_routes_and_todo.py

This script creates Next.js stub pages and adds them to the TODO list,
but no longer creates API stub routers as they're unused.
"""
from pathlib import Path
import re, textwrap

ROOT  = Path(__file__).resolve().parents[2]
OUT   = ROOT / "output"
WEB   = ROOT / "apps/web/src/app"
TODO  = ROOT / "docs/todo-tasks.md"

CAMEL = lambda s: ''.join(p.title() for p in re.split(r'[/_-]', s))

def ensure_page(slug:str):
    d = WEB / slug
    d.mkdir(parents=True, exist_ok=True)
    f = d / "page.tsx"
    if not f.exists():
        f.write_text(f"export default function {CAMEL(slug)}() {{return <div>🚧 {slug}</div>;}}\n")

def append_todo(slug:str):
    box = f"- [ ] `{slug}` page"
    text = TODO.read_text() if TODO.exists() else ""
    if box not in text:
        TODO.write_text(box + "\n", append=True)

def main():
    for fp in OUT.glob('melligold.com_*.json'):
        slug = fp.stem.replace('melligold.com_', '').strip('_').replace('_', '/').replace('#', '')
        ensure_page(slug)
        append_todo(slug)
    print('✅ Sync complete.')

if __name__ == '__main__':
    main()