import { marked } from 'marked';
import * as TurndownService from 'turndown';

/**
 * Convert HTML to Markdown
 * @param html HTML content to convert
 * @returns Markdown content
 */
export function htmlToMarkdown(html: string): string {
  if (!html) return '';
  
  try {
    const turndownService = new (TurndownService as any)({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      emDelimiter: '*',
    });
    
    // Configure turndown to preserve certain HTML elements
    turndownService.keep(['div', 'span']);
    
    // Additional rule to handle code blocks better
    turndownService.addRule('fencedCodeBlock', {
      filter: function(node: HTMLElement) {
        return (
          node.nodeName === 'PRE' &&
          node.firstChild &&
          node.firstChild.nodeName === 'CODE'
        );
      },
      replacement: function(_content: string, node: HTMLElement) {
        const code = node.firstChild?.textContent || '';
        const lang = node.firstChild?.getAttribute?.('class') || '';
        const language = lang.replace(/^language-/, '');
        return `\n\`\`\`${language}\n${code}\n\`\`\`\n`;
      },
    });
    
    return turndownService.turndown(html);
  } catch (error) {
    console.error('Error converting HTML to Markdown:', error);
    return html;
  }
}

/**
 * Convert Markdown to HTML
 * @param markdown Markdown content to convert
 * @returns HTML content
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown) return '';
  
  try {
    // Use synchronous version of marked
    return marked.parse(markdown, { async: false }) as string;
  } catch (error) {
    console.error('Error converting Markdown to HTML:', error);
    return markdown;
  }
} 