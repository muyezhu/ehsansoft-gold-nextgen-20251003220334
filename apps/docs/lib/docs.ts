import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { SearchableDocument } from './search';

export type DocContent = {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  url: string;
  section?: string;
  version?: string;
  keywords?: string[];
  date?: Date;
};

/**
 * Read and parse a markdown file
 */
export function readMarkdownFile(filePath: string): DocContent | null {
  try {
    const fileContents = fs.readFileSync(filePath, 'utf8');
    const { data, content } = matter(fileContents);
    
    // Extract content for the excerpt
    const excerpt = content
      .replace(/\n/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 300) + '...';
    
    // Generate URL based on the file path
    let url = filePath
      .replace(/\.md$/, '')
      .replace(/\/index$/, '')
      .replace(/^content/, '');
    
    // Extract version and section from the URL path
    let version: string | undefined;
    let section: string | undefined;
    
    const pathParts = url.split('/').filter(Boolean);
    if (pathParts.length > 0) {
      if (pathParts[0] === 'v1' || pathParts[0] === 'v2') {
        version = pathParts[0];
        if (pathParts.length > 1) {
          section = pathParts.slice(1).join('/');
        }
      } else {
        section = pathParts.join('/');
      }
    }
    
    return {
      id: filePath,
      title: data.title || 'Untitled Document',
      content,
      excerpt,
      url,
      version,
      section,
      keywords: data.keywords || [],
      date: data.date ? new Date(data.date) : undefined,
    };
  } catch (err) {
    console.error(`Error reading file ${filePath}:`, err);
    return null;
  }
}

/**
 * Get all markdown files recursively from a directory
 */
export function getMarkdownFiles(dir: string): string[] {
  let results: string[] = [];
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const itemPath = path.join(dir, item);
    const stat = fs.statSync(itemPath);
    
    if (stat.isDirectory()) {
      results = results.concat(getMarkdownFiles(itemPath));
    } else if (item.endsWith('.md') || item.endsWith('.mdx')) {
      results.push(itemPath);
    }
  }
  
  return results;
}

/**
 * Get all docs content
 */
export async function getAllDocs(): Promise<DocContent[]> {
  try {
    const contentDir = path.join(process.cwd(), 'content');
    const files = getMarkdownFiles(contentDir);
    
    const docs = files
      .map(file => readMarkdownFile(file))
      .filter((doc): doc is DocContent => doc !== null);
    
    return docs;
  } catch (err) {
    console.error('Error getting docs:', err);
    return [];
  }
}

/**
 * Convert docs to searchable documents
 */
export function docsToSearchable(docs: DocContent[]): SearchableDocument[] {
  return docs.map(doc => ({
    id: doc.id,
    title: doc.title,
    content: doc.content,
    url: doc.url,
    section: doc.section,
    version: doc.version,
    keywords: doc.keywords,
  }));
}

/**
 * Get a specific doc by its path
 */
export async function getDocByPath(docPath: string): Promise<DocContent | null> {
  try {
    // Normalize path to match content directory structure
    const normalizedPath = docPath.startsWith('/')
      ? docPath.substring(1)
      : docPath;
    
    const contentPath = path.join(process.cwd(), 'content', `${normalizedPath}.md`);
    
    // Try with .md extension first
    if (fs.existsSync(contentPath)) {
      return readMarkdownFile(contentPath);
    }
    
    // If not found, try with .mdx extension
    const contentPathMdx = path.join(process.cwd(), 'content', `${normalizedPath}.mdx`);
    if (fs.existsSync(contentPathMdx)) {
      return readMarkdownFile(contentPathMdx);
    }
    
    // If still not found, try with /index.md
    const indexPath = path.join(process.cwd(), 'content', normalizedPath, 'index.md');
    if (fs.existsSync(indexPath)) {
      return readMarkdownFile(indexPath);
    }
    
    // If still not found, try with /index.mdx
    const indexPathMdx = path.join(process.cwd(), 'content', normalizedPath, 'index.mdx');
    if (fs.existsSync(indexPathMdx)) {
      return readMarkdownFile(indexPathMdx);
    }
    
    return null;
  } catch (err) {
    console.error(`Error getting doc by path ${docPath}:`, err);
    return null;
  }
} 