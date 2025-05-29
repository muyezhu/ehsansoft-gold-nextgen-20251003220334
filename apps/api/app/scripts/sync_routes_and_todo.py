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
WEB   = ROOT / "apps/web/app"
TODO  = ROOT / "docs/todo-tasks.md"

CAMEL = lambda s: ''.join(p.title() for p in re.split(r'[/_-]', s))

def ensure_page(slug:str):
    d = WEB / slug
    d.mkdir(parents=True, exist_ok=True)
    f = d / "page.tsx"
    if not f.exists():
        f.write_text(f"""import {{ Card }} from "@/components/ui/card";

export default function {CAMEL(slug)}() {{
  return (
    <Card className="prose mx-auto my-16 p-10 text-center">
      <h1 className="text-3xl font-bold mb-4">Coming Soon</h1>
      <p>This page (<code>/{slug}</code>) is scaffolded automatically.</p>
    </Card>
  );
}}
""")

def append_todo(slug:str):
    box = f"- [ ] `{slug}` page"
    text = TODO.read_text() if TODO.exists() else ""
    if box not in text:
        with open(TODO, 'a', encoding='utf-8') as f:
            f.write(box + "\n")

def main():
    for fp in OUT.glob('melligold.com_*.json'):
        slug = fp.stem.replace('melligold.com_', '').strip('_').replace('_', '/').replace('#', '')
        ensure_page(slug)
        append_todo(slug)
    print('✅ Sync complete.')

if __name__ == '__main__':
    main()