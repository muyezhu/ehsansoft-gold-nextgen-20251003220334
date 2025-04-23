"""
Generate React pages with content from JSON files.
Run: python scripts/generate_pages.py
"""
import json
import os
import re
from pathlib import Path
import textwrap
import html

# Path configuration
ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT.parent / "output"
WEB_DIR = ROOT / "apps/web/src/app"

# Priority pages to implement first
HIGH_PRIORITY_PAGES = [
    "customer/panel",
    "customer/buy/sell/currency/XAU18/buy",
    "customer/wallet/gold",
    "customer/wallet/irt",
    "customer/automatic/buysell"
]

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

def extract_title(html_content):
    """Extract the page title from HTML."""
    title_match = re.search(r'<title>(.*?)</title>', html_content, re.IGNORECASE)
    if title_match:
        return title_match.group(1)
    return ""

def extract_headings(html_content):
    """Extract headings from HTML content."""
    headings = []
    heading_pattern = re.compile(r'<h[1-4][^>]*>(.*?)</h[1-4]>', re.IGNORECASE | re.DOTALL)
    for match in heading_pattern.finditer(html_content):
        heading_text = re.sub(r'<[^>]+>', '', match.group(1)).strip()
        if heading_text and len(heading_text) > 0:
            headings.append(heading_text)
    return headings[:5]  # Return up to 5 headings

def extract_paragraphs(html_content):
    """Extract paragraphs from HTML content."""
    paragraphs = []
    paragraph_pattern = re.compile(r'<p[^>]*>(.*?)</p>', re.IGNORECASE | re.DOTALL)
    for match in paragraph_pattern.finditer(html_content):
        paragraph_text = re.sub(r'<[^>]+>', '', match.group(1)).strip()
        if paragraph_text and len(paragraph_text) > 20:  # Only meaningful paragraphs
            paragraphs.append(paragraph_text)
    return paragraphs[:5]  # Return up to 5 paragraphs

def has_tables(html_content):
    """Check if HTML contains tables."""
    return '<table' in html_content.lower()

def has_forms(html_content):
    """Check if HTML contains forms."""
    return '<form' in html_content.lower()

def count_forms(html_content):
    """Count the number of forms in HTML."""
    return html_content.lower().count('<form')

def extract_main_content(html_content):
    """Extract main content from HTML using regex."""
    try:
        # Extract title
        title = extract_title(html_content)
        
        # Extract headings
        headings = extract_headings(html_content)
        
        # Extract paragraphs
        paragraphs = extract_paragraphs(html_content)
        
        # Check for tables and forms
        tables_exist = has_tables(html_content)
        forms_exist = has_forms(html_content)
        form_count = count_forms(html_content)
        
        return {
            'title': title,
            'headings': headings,
            'paragraphs': paragraphs,
            'has_tables': tables_exist,
            'has_forms': forms_exist,
            'form_count': form_count
        }
    except Exception as e:
        print(f"Error extracting content: {e}")
        return {
            'title': "Error parsing content",
            'headings': [],
            'paragraphs': [],
            'has_tables': False,
            'has_forms': False,
            'form_count': 0
        }

def generate_page_content(slug, content_data):
    """Generate React page content based on extracted data."""
    component_name = to_camel_case(slug)
    
    # Define component imports based on content
    imports = ["import { Card } from '@/packages/ui/src/card';"]
    imports.append("import { Heading } from '@/packages/ui/src/heading';")
    
    if content_data['has_tables']:
        imports.append("import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/packages/ui/src/table';")
    
    if content_data['has_forms']:
        imports.append("import { Input } from '@/packages/ui/src/input';")
        imports.append("import { Button } from '@/packages/ui/src/button';")
        imports.append("import { useState } from 'react';")
    
    # Generate component JSX
    jsx_parts = []
    
    # Create page title
    title = content_data['title'] or f"{component_name} Page"
    jsx_parts.append(f"<Heading size=\"lg\" className=\"mb-6\">{html.escape(title)}</Heading>")
    
    # Add main headings and paragraphs
    for i, heading in enumerate(content_data['headings'][:3]):
        jsx_parts.append(f"<Heading size=\"md\" className=\"mt-6 mb-2\">{html.escape(heading)}</Heading>")
        if i < len(content_data['paragraphs']):
            jsx_parts.append(f"<p className=\"mb-4\">{html.escape(content_data['paragraphs'][i])}</p>")
    
    # Add remaining paragraphs
    for p in content_data['paragraphs'][len(content_data['headings']):3]:
        jsx_parts.append(f"<p className=\"mb-4\">{html.escape(p)}</p>")
    
    # Add table placeholder if page has tables
    if content_data['has_tables']:
        table_jsx = textwrap.dedent("""
          <div className="my-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>Item 1</TableCell>
                  <TableCell>Sample description</TableCell>
                  <TableCell>Sample value</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Item 2</TableCell>
                  <TableCell>Sample description</TableCell>
                  <TableCell>Sample value</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        """)
        jsx_parts.append(table_jsx)
    
    # Add form placeholder if page has forms
    if content_data['has_forms']:
        form_jsx = textwrap.dedent("""
          <form className="mt-6" onSubmit={(e) => { e.preventDefault(); alert('Form submitted!'); }}>
            <div className="mb-4">
              <label htmlFor="input1" className="block text-sm font-medium mb-1">Input Field</label>
              <Input id="input1" placeholder="Enter value" />
            </div>
            <Button type="submit" variant="gold">Submit</Button>
          </form>
        """)
        jsx_parts.append(form_jsx)
    
    # Generate the complete component
    jsx_content = "\n  ".join(jsx_parts)
    
    if content_data['has_forms']:
        component_template = textwrap.dedent(f"""
        {os.linesep.join(imports)}

        export default function {component_name}() {{
          const [formData, setFormData] = useState({{}});
          
          const handleChange = (e) => {{
            const {{ name, value }} = e.target;
            setFormData(prev => ({{ ...prev, [name]: value }}));
          }};
          
          const handleSubmit = (e) => {{
            e.preventDefault();
            alert('Form submitted: ' + JSON.stringify(formData));
          }};
          
          return (
            <Card className="max-w-4xl mx-auto my-8 p-8">
              {jsx_content}
            </Card>
          );
        }}
        """)
    else:
        component_template = textwrap.dedent(f"""
        {os.linesep.join(imports)}

        export default function {component_name}() {{
          return (
            <Card className="max-w-4xl mx-auto my-8 p-8">
              {jsx_content}
            </Card>
          );
        }}
        """)
    
    return component_template

def process_page(slug):
    """Process a single page and create its implementation."""
    print(f"Processing page: {slug}")
    clean_slug_path = clean_slug(slug)
    
    # Find JSON file for this slug
    json_file = None
    for filepath in OUTPUT_DIR.glob(f"melligold*{slug.replace('/', '_')}*.json"):
        json_file = filepath
        break
    
    if not json_file:
        print(f"No JSON file found for {slug}")
        return
    
    try:
        with open(json_file, 'r', encoding='utf-8') as f:
            try:
                data = json.load(f)
                html_content = data.get('html', '')
            except json.JSONDecodeError:
                # If JSON is invalid, try to read the file as text and extract HTML
                f.seek(0)
                file_content = f.read()
                html_match = re.search(r'<html.*?>(.*?)</html>', file_content, re.DOTALL | re.IGNORECASE)
                html_content = html_match.group(0) if html_match else file_content
        
        content_data = extract_main_content(html_content)
        
        # Generate and write React component
        component_content = generate_page_content(clean_slug_path, content_data)
        
        # Create directory if needed
        component_dir = WEB_DIR / clean_slug_path
        component_dir.mkdir(parents=True, exist_ok=True)
        
        # Write the component file
        component_file = component_dir / "page.tsx"
        with open(component_file, 'w', encoding='utf-8') as f:
            f.write(component_content)
        
        print(f"✅ Generated {component_file}")
    except Exception as e:
        print(f"❌ Error processing {slug}: {e}")

def main():
    """Main function to process all high priority pages."""
    print("Generating pages with real content from JSON data...")
    
    for slug in HIGH_PRIORITY_PAGES:
        process_page(slug)
    
    print("✅ Page generation complete!")

if __name__ == "__main__":
    main() 