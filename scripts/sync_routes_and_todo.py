"""
Synchronise pages, API stubs and TODO list with scraped JSON files.
Run:  python scripts/sync_routes_and_todo.py
"""
from pathlib import Path
import re, textwrap, os
import json
import shutil
from collections import defaultdict

ROOT  = Path(__file__).resolve().parents[1]
OUT   = ROOT / "output"
WEB   = ROOT / "apps/web/src/app"
API   = ROOT / "apps/api/app/routers"
TODO  = ROOT / "docs/todo-tasks.md"

def clean_slug(slug: str):
    """Clean up slugs with special characters."""
    # Replace tab= parameters with -tab-{number} format
    slug = re.sub(r'//tab=(\d)', r'/tab-\1', slug)
    # Remove any other special characters
    return slug.strip('/').replace('//', '/')

def to_camel_case(s: str):
    # Convert slug to CamelCase for component name
    # example: "customer/profile/edit" -> "CustomerProfileEdit"
    return ''.join(p.title() for p in re.split(r'[/_-]', s))

def ensure_page(slug:str):
    # Clean the slug for file path
    clean_slug_path = clean_slug(slug)
    d = WEB / clean_slug_path
    d.mkdir(parents=True, exist_ok=True)
    f = d / "page.tsx"
    component_name = to_camel_case(clean_slug_path)
    
    # Fix if the file exists but has the template string error
    if f.exists():
        try:
            content = f.read_text(encoding='utf-8', errors='ignore')
            if "{re.sub" in content:
                print(f"  Fixing broken component in {clean_slug_path}")
                fixed_content = textwrap.dedent(f'''
                    import {{ Card }} from "@/packages/ui/src/card";

                    export default function {component_name}() {{
                      return (
                        <Card className="prose mx-auto my-16 p-10 text-center">
                          <h1 className="text-3xl font-bold mb-4">Coming Soon</h1>
                          <p>This page (<code>/{slug}</code>) is scaffolded automatically.</p>
                        </Card>
                      );
                    }}
                ''')
                f.write_text(fixed_content.lstrip(), encoding='utf-8')
        except Exception as e:
            print(f"  Error checking file {f}: {e}")
    elif not f.exists():
        content = textwrap.dedent(f'''
            import {{ Card }} from "@/packages/ui/src/card";

            export default function {component_name}() {{
              return (
                <Card className="prose mx-auto my-16 p-10 text-center">
                  <h1 className="text-3xl font-bold mb-4">Coming Soon</h1>
                  <p>This page (<code>/{slug}</code>) is scaffolded automatically.</p>
                </Card>
              );
            }}
        ''')
        f.write_text(content.lstrip(), encoding='utf-8')

def ensure_router(slug:str):
    clean_slug_path = clean_slug(slug)
    r = API / f"pages_{clean_slug_path.replace('/', '_')}.py"
    if r.exists():
        return
    r.write_text(textwrap.dedent(f"""
        from fastapi import APIRouter, HTTPException
        router = APIRouter(prefix='/{slug}')
        @router.get('/')
        async def get():
            raise HTTPException(501)
    """), encoding='utf-8')

def categorize_page(slug: str):
    """Categorize a page into a section based on its slug."""
    if slug == "":
        return None  # Skip empty slugs
        
    # High Priority (Core User Journey)
    if any(pattern in slug for pattern in ["panel", "buy/sell", "wallet", "automatic/buysell"]):
        return "high"
        
    # Medium Priority (User Account)
    if any(pattern in slug for pattern in ["account", "register", "forget/password", "profile/edit"]):
        return "medium"
        
    # Support Features
    if any(pattern in slug for pattern in ["cards", "ticket", "notifications", "error/report", 
                                         "withdrawal", "withdraw", "ceiling/increase"]):
        return "support"
        
    # Information Pages
    if any(pattern in slug for pattern in ["about-us", "faq", "licenses", "contact-us", 
                                         "physical/delivery", "inperson/delivery"]):
        return "info"
        
    # All other pages
    return "optional"

def normalize_slug(slug: str):
    """Clean up slug for better display in TODO file."""
    # Fix tab parameters
    slug = re.sub(r'//tab=(\d)', r'/tab-\1', slug)
    # Clean up other issues
    return slug.strip('/').replace('//', '/')

def create_todo_file(all_pages: list):
    """Create a well-structured TODO file with categorized pages."""
    # Skip empty slugs and normalize all slugs
    normalized_pages = [normalize_slug(p) for p in all_pages if p]
    
    # Group pages by category
    categories = defaultdict(list)
    for page in normalized_pages:
        category = categorize_page(page)
        if category:
            categories[category].append(page)
    
    # Descriptions for pages
    descriptions = {
        # High Priority
        "customer/panel": "Main dashboard",
        "customer/buy/sell/currency/XAU18/buy": "Gold trading interface",
        "customer/wallet/gold": "Gold asset management",
        "customer/wallet/irt": "Currency management",
        "customer/automatic/buysell": "Automated trading",
        
        # Medium Priority
        "account": "User authentication",
        "register": "New user registration",
        "forget/password": "Password recovery",
        "customer/profile/edit": "Profile management",
        "customer/profile/edit/tab-2": "Profile additional info",
        "customer/profile/edit/tab-3": "Profile security",
        "customer/profile/edit/tab-5": "Profile preferences",
        
        # Support Features
        "customer/cards": "Payment methods",
        "customer/ticket": "Support tickets",
        "customer/notifications": "User notifications",
        "customer/error/report": "Error reporting system",
        "customer/withdrawal/list": "Transaction history",
        "customer/withdraw": "Withdrawal interface",
        "customer/request/ceiling/increase": "Limit increase requests",
        
        # Information Pages
        "about-us": "Company information",
        "faq": "Frequently asked questions",
        "licenses": "Legal certifications",
        "contact-us": "Contact details",
        "physical/delivery": "Gold delivery info",
        "customer/inperson/delivery": "In-person delivery process",
        "customer/inperson/delivery/list": "Delivery tracking",
        
        # Optional Features
        "academy": "Educational content",
        "melligold/media": "News and updates",
        "melligold/path": "Company roadmap",
        "application": "Mobile app info",
        "customer/BuySell/list": "Trade history",
        "customer/gift": "Gift cards",
        "customer/increase/inventory": "Inventory management",
        "customer/quick/purchase/packages": "Package deals",
        "customer/referral": "Referral program"
    }
    
    # Create the content
    content = []
    content.append("# 📝 MelliGold NextGen - Project Tasks\n")
    
    # Page Implementation Section
    content.append("## 🚧 Page Implementation Priority\n")
    
    # High Priority
    content.append("### High Priority (Core User Journey)")
    for page in sorted(categories.get("high", [])):
        desc = descriptions.get(page, "Implementation needed")
        content.append(f"- [ ] `{page}` page - {desc}")
    content.append("")
    
    # Medium Priority
    content.append("### Medium Priority (User Account)")
    for page in sorted(categories.get("medium", [])):
        desc = descriptions.get(page, "Implementation needed")
        content.append(f"- [ ] `{page}` page - {desc}")
    content.append("")
    
    # Support Features
    content.append("### Support Features")
    for page in sorted(categories.get("support", [])):
        desc = descriptions.get(page, "Implementation needed")
        content.append(f"- [ ] `{page}` page - {desc}")
    content.append("")
    
    # Information Pages
    content.append("### Information Pages")
    for page in sorted(categories.get("info", [])):
        desc = descriptions.get(page, "Implementation needed")
        content.append(f"- [ ] `{page}` page - {desc}")
    content.append("")
    
    # Optional Features
    content.append("### Optional Features")
    for page in sorted(categories.get("optional", [])):
        desc = descriptions.get(page, "Implementation needed")
        content.append(f"- [ ] `{page}` page - {desc}")
    content.append("")
    
    # Backend Section
    content.append("## ⚙️ Backend Development\n")
    
    content.append("### API Development")
    content.append("- [ ] Set up PostgreSQL 16 with `pg_trgm` and seed with legacy data")
    content.append("- [ ] Implement and document all API endpoints for page functionality")
    content.append("- [ ] Expose `/ws/prices` WebSocket streaming live gold quotes")
    content.append("- [ ] Create user authentication and authorization system")
    content.append("- [ ] Design and implement transaction processing system")
    content.append("")
    
    content.append("### Automation & Integration")
    content.append("- [ ] Create nightly Celery task to invoke Firecrawl → update DB")
    content.append("- [ ] Implement payment gateway integrations")
    content.append("- [ ] Set up notification service (email, SMS, in-app)")
    content.append("- [ ] Create backup and recovery processes")
    content.append("")
    
    # Frontend Section
    content.append("## 💻 Frontend Development\n")
    
    content.append("### Core Components")
    content.append("- [ ] Build responsive layout system for all screen sizes")
    content.append("- [ ] Create Recharts live gold price widget with real-time updates")
    content.append("- [ ] Develop form components with validation")
    content.append("- [ ] Implement authentication flow and protected routes")
    content.append("")
    
    content.append("### Implementation")
    content.append("- [ ] Flesh out stub pages with real content and forms")
    content.append("- [ ] Integrate openapi-typescript generated client")
    content.append("- [ ] Create responsive mobile views for all pages")
    content.append("- [ ] Implement dark/light mode")
    content.append("")
    
    # Quality Section
    content.append("## 🧪 Quality Assurance\n")
    
    content.append("### Testing")
    content.append("- [ ] Add Vitest unit tests for utils/components")
    content.append("- [ ] Add Playwright E2E for critical flows")
    content.append("- [ ] Implement API integration tests")
    content.append("- [ ] Create performance testing suite")
    content.append("")
    
    content.append("### DevOps")
    content.append("- [ ] Set up CI/CD pipeline for automated testing")
    content.append("- [ ] Enable Turborepo remote cache service")
    content.append("- [ ] Configure monitoring and error tracking")
    content.append("- [ ] Implement staged deployment process")
    content.append("")
    
    # Accessibility Section
    content.append("## ♿ Accessibility & Compliance\n")
    
    content.append("### Accessibility")
    content.append("- [ ] Follow Radix UI a11y guidance for every interactive component")
    content.append("- [ ] Implement keyboard navigation throughout the application")
    content.append("- [ ] Ensure proper contrast ratios and text scaling")
    content.append("- [ ] Add screen reader support for critical flows")
    content.append("")
    
    content.append("### Compliance")
    content.append("- [ ] Implement GDPR compliance features")
    content.append("- [ ] Create privacy policy and terms of service pages")
    content.append("- [ ] Ensure KYC/AML compliance in user flows")
    content.append("- [ ] Set up security audit process")
    
    # Write the file
    TODO.write_text("\n".join(content), encoding='utf-8')
    print(f"Created organized TODO file at {TODO}")

def append_todo(slug:str):
    """Add a page to the TODO list using the old method.
    This is kept for backwards compatibility but is not used when 
    create_todo_file() is called."""
    if not slug:  # Skip empty slugs
        return
        
    box = f"- [ ] `{slug}` page"
    if not TODO.exists():
        TODO.write_text(box + "\n", encoding='utf-8')
        return
    
    try:
        text = TODO.read_text(encoding='utf-8', errors='ignore')
        if box not in text:
            with open(TODO, 'a', encoding='utf-8') as f:
                f.write(box + "\n")
    except Exception as e:
        print(f"Warning: Could not update TODO file: {e}")
        # Create a new file if there's an issue
        with open(TODO, 'w', encoding='utf-8') as f:
            f.write(box + "\n")

def fix_existing_components():
    """Find and fix all components with template string errors."""
    fixed_count = 0
    for tsx_file in WEB.glob('**/page.tsx'):
        try:
            content = tsx_file.read_text(encoding='utf-8', errors='ignore')
            if "{re.sub" in content:
                slug = str(tsx_file.parent).replace(str(WEB), '').replace('\\', '/')
                component_name = to_camel_case(slug)
                print(f"  Fixing broken component in {slug}")
                fixed_content = textwrap.dedent(f'''
                    import {{ Card }} from "@/packages/ui/src/card";

                    export default function {component_name}() {{
                      return (
                        <Card className="prose mx-auto my-16 p-10 text-center">
                          <h1 className="text-3xl font-bold mb-4">Coming Soon</h1>
                          <p>This page (<code>{slug}</code>) is scaffolded automatically.</p>
                        </Card>
                      );
                    }}
                ''')
                tsx_file.write_text(fixed_content.lstrip(), encoding='utf-8')
                fixed_count += 1
        except Exception as e:
            print(f"  Error fixing file {tsx_file}: {e}")
    return fixed_count

def cleanup_duplicate_tab_dirs():
    """Clean up duplicate 'tab=' directories by removing them."""
    # Find all tab= directories
    tab_dirs = list(WEB.glob('**/tab=*'))
    
    for tab_dir in tab_dirs:
        try:
            if tab_dir.exists():
                print(f"  Removing duplicate directory: {tab_dir}")
                shutil.rmtree(tab_dir)
        except Exception as e:
            print(f"  Error removing tab directory {tab_dir}: {e}")

def main():
    # First fix any existing broken components
    fixed_count = fix_existing_components()
    if fixed_count > 0:
        print(f"Fixed {fixed_count} broken components")
    
    # Clean up duplicate tab directories
    cleanup_duplicate_tab_dirs()
    
    # Collect all pages
    all_pages = []
    
    # Then process JSON files
    for fp in OUT.glob('melligold.com_*.json'):
        try:
            slug = fp.stem.replace('melligold.com_', '').strip('_').replace('_', '/').replace('#', '')
            print(f"Processing: {slug}")
            ensure_page(slug)
            ensure_router(slug)
            all_pages.append(slug)
        except Exception as e:
            print(f"Error processing {fp.name}: {e}")
    
    # Create the organized TODO file
    create_todo_file(all_pages)
    
    print('✅ Sync complete.')

if __name__ == '__main__':
    main() 