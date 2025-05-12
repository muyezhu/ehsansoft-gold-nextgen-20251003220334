'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Typography from '@tiptap/extension-typography';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { lowlight } from 'lowlight';
import DOMPurify from 'isomorphic-dompurify';

// Import UI components
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Image as ImageIcon,
  Table as TableIcon,
  Check,
  Highlighter,
  X,
  CheckSquare,
  Redo,
  Undo,
  AlignJustify,
  PanelLeftClose,
  PanelLeft,
  RotateCcw,
  Download,
  FileDown,
  FileUp,
} from 'lucide-react';

import { Button } from '../ui/button';
import { Toggle } from '../ui/toggle';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { Separator } from '../ui/separator';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from '../ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

interface TipTapEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  autofocus?: boolean;
  onSave?: () => void;
  minLength?: number;
  maxLength?: number;
  onValidationError?: (error: string) => void;
}

// HTML to Markdown conversion helper functions
const htmlToMarkdown = (html: string): string => {
  // Simple HTML to Markdown converter
  let markdown = html;
  
  // Replace paragraph tags
  markdown = markdown.replace(/<p>(.*?)<\/p>/gi, '$1\n\n');
  
  // Replace heading tags
  markdown = markdown.replace(/<h1>(.*?)<\/h1>/gi, '# $1\n\n');
  markdown = markdown.replace(/<h2>(.*?)<\/h2>/gi, '## $1\n\n');
  markdown = markdown.replace(/<h3>(.*?)<\/h3>/gi, '### $1\n\n');
  markdown = markdown.replace(/<h4>(.*?)<\/h4>/gi, '#### $1\n\n');
  markdown = markdown.replace(/<h5>(.*?)<\/h5>/gi, '##### $1\n\n');
  markdown = markdown.replace(/<h6>(.*?)<\/h6>/gi, '###### $1\n\n');
  
  // Replace bold tags
  markdown = markdown.replace(/<strong>(.*?)<\/strong>/gi, '**$1**');
  markdown = markdown.replace(/<b>(.*?)<\/b>/gi, '**$1**');
  
  // Replace italic tags
  markdown = markdown.replace(/<em>(.*?)<\/em>/gi, '*$1*');
  markdown = markdown.replace(/<i>(.*?)<\/i>/gi, '*$1*');
  
  // Replace underline with emphasis (markdown doesn't have underline)
  markdown = markdown.replace(/<u>(.*?)<\/u>/gi, '_$1_');
  
  // Replace strikethrough
  markdown = markdown.replace(/<s>(.*?)<\/s>/gi, '~~$1~~');
  markdown = markdown.replace(/<del>(.*?)<\/del>/gi, '~~$1~~');
  
  // Replace unordered lists
  markdown = markdown.replace(/<ul>(.*?)<\/ul>/gis, (match) => {
    return match
      .replace(/<li>(.*?)<\/li>/gi, '- $1\n')
      .replace(/<ul>|<\/ul>/gi, '');
  });
  
  // Replace ordered lists
  markdown = markdown.replace(/<ol>(.*?)<\/ol>/gis, (match) => {
    let counter = 1;
    return match
      .replace(/<li>(.*?)<\/li>/gi, () => `${counter++}. $1\n`)
      .replace(/<ol>|<\/ol>/gi, '');
  });
  
  // Replace blockquotes
  markdown = markdown.replace(/<blockquote>(.*?)<\/blockquote>/gis, '> $1\n\n');
  
  // Replace code blocks
  markdown = markdown.replace(/<pre><code>(.*?)<\/code><\/pre>/gis, '```\n$1\n```\n\n');
  
  // Replace inline code
  markdown = markdown.replace(/<code>(.*?)<\/code>/gi, '`$1`');
  
  // Replace links
  markdown = markdown.replace(/<a href="(.*?)".*?>(.*?)<\/a>/gi, '[$2]($1)');
  
  // Replace images
  markdown = markdown.replace(/<img src="(.*?)".*?alt="(.*?)".*?>/gi, '![$2]($1)');
  markdown = markdown.replace(/<img src="(.*?)".*?>/gi, '![]($1)');
  
  // Replace tables
  markdown = markdown.replace(/<table>(.*?)<\/table>/gis, (match) => {
    let result = '';
    
    // Replace table headers
    match = match.replace(/<thead>(.*?)<\/thead>/gis, (headerMatch) => {
      let headerRow = '';
      let separatorRow = '';
      
      headerMatch = headerMatch.replace(/<tr>(.*?)<\/tr>/gi, (trMatch) => {
        trMatch = trMatch.replace(/<th>(.*?)<\/th>/gi, (thMatch, content) => {
          headerRow += `| ${content.trim()} `;
          separatorRow += '| --- ';
          return '';
        });
        return '';
      });
      
      return headerRow + '|\n' + separatorRow + '|\n';
    });
    
    // Replace table body
    match = match.replace(/<tbody>(.*?)<\/tbody>/gis, (bodyMatch) => {
      return bodyMatch.replace(/<tr>(.*?)<\/tr>/gi, (trMatch) => {
        let rowResult = '';
        
        trMatch = trMatch.replace(/<td>(.*?)<\/td>/gi, (tdMatch, content) => {
          rowResult += `| ${content.trim()} `;
          return '';
        });
        
        return rowResult + '|\n';
      });
    });
    
    // Remove table tags
    result = match.replace(/<table>|<\/table>|<tbody>|<\/tbody>/gi, '');
    
    return result + '\n\n';
  });
  
  // Clean up extra spaces and line breaks
  markdown = markdown.replace(/\n\s*\n\s*\n/g, '\n\n');
  
  return markdown.trim();
};

// Markdown to HTML conversion helper functions
const markdownToHtml = (markdown: string): string => {
  // Simple Markdown to HTML converter
  let html = markdown;
  
  // Replace code blocks
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  
  // Replace inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  
  // Replace headings
  html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>');
  html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>');
  html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');
  html = html.replace(/^#### (.*?)$/gm, '<h4>$1</h4>');
  html = html.replace(/^##### (.*?)$/gm, '<h5>$1</h5>');
  html = html.replace(/^###### (.*?)$/gm, '<h6>$1</h6>');
  
  // Replace bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');
  
  // Replace italic
  html = html.replace(/\*([^\*]+)\*/g, '<em>$1</em>');
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>');
  
  // Replace strikethrough
  html = html.replace(/~~(.*?)~~/g, '<s>$1</s>');
  
  // Replace blockquotes
  html = html.replace(/^> (.*?)$/gm, '<blockquote>$1</blockquote>');
  
  // Replace unordered lists
  let ulMatches = html.match(/^- (.*?)(?:\n|$)/gm);
  if (ulMatches) {
    ulMatches.forEach(match => {
      const listItem = match.replace(/^- (.*?)(?:\n|$)/, '<li>$1</li>');
      html = html.replace(match, listItem);
    });
    html = html.replace(/(<li>.*?<\/li>)+/g, '<ul>$&</ul>');
  }
  
  // Replace ordered lists
  let olMatches = html.match(/^\d+\. (.*?)(?:\n|$)/gm);
  if (olMatches) {
    olMatches.forEach(match => {
      const listItem = match.replace(/^\d+\. (.*?)(?:\n|$)/, '<li>$1</li>');
      html = html.replace(match, listItem);
    });
    html = html.replace(/(<li>.*?<\/li>)+/g, '<ol>$&</ol>');
  }
  
  // Replace links
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>');
  
  // Replace images
  html = html.replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1">');
  
  // Replace table
  const tableRegex = /^\|(.+)\|\n\|([\s-:]+)\|\n(\|.+\|\n)+/gm;
  html = html.replace(tableRegex, (match) => {
    const lines = match.trim().split('\n');
    let tableHtml = '<table><thead><tr>';
    
    // Header row
    lines[0].split('|').forEach((cell, index) => {
      if (index !== 0 && index !== lines[0].split('|').length - 1) {
        tableHtml += `<th>${cell.trim()}</th>`;
      }
    });
    
    tableHtml += '</tr></thead><tbody>';
    
    // Data rows
    for (let i = 2; i < lines.length; i++) {
      tableHtml += '<tr>';
      lines[i].split('|').forEach((cell, index) => {
        if (index !== 0 && index !== lines[i].split('|').length - 1) {
          tableHtml += `<td>${cell.trim()}</td>`;
        }
      });
      tableHtml += '</tr>';
    }
    
    tableHtml += '</tbody></table>';
    return tableHtml;
  });
  
  // Replace paragraphs (should be last to avoid nested paragraphs)
  html = html.replace(/^([^<].*?)$/gm, '<p>$1</p>');
  
  // Clean up
  html = html.replace(/<\/p>\s*<p>/g, '</p><p>');
  
  return html;
};

const MenuBar = ({ editor }: { editor: Editor | null }) => {
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageTab, setImageTab] = useState<'url' | 'upload'>('url');
  const [isUploading, setIsUploading] = useState(false);
  const [isMarkdownDialogOpen, setIsMarkdownDialogOpen] = useState(false);
  const [markdownContent, setMarkdownContent] = useState('');
  const [markdownMode, setMarkdownMode] = useState<'import' | 'export'>('export');
  const [isTableDialogOpen, setIsTableDialogOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableWithHeaderRow, setTableWithHeaderRow] = useState(true);

  if (!editor) {
    return null;
  }

  const handleLinkSubmit = () => {
    if (linkUrl) {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: linkUrl })
        .run();
    } else {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    }
    setIsLinkDialogOpen(false);
    setLinkUrl('');
  };

  const handleImageSubmit = () => {
    if (imageTab === 'url' && imageUrl) {
      editor.chain().focus().setImage({ src: imageUrl }).run();
      setIsImageDialogOpen(false);
      setImageUrl('');
    } else if (imageTab === 'upload' && imageFile) {
      setIsUploading(true);
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          editor.chain().focus().setImage({ src: e.target.result.toString() }).run();
          setIsUploading(false);
          setIsImageDialogOpen(false);
          setImageFile(null);
        }
      };
      reader.onerror = () => {
        console.error('Error reading file');
        setIsUploading(false);
      };
      reader.readAsDataURL(imageFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Check if file is an image
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      // Check file size (limit to 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
      }
      setImageFile(file);
    }
  };

  const addTable = () => {
    editor
      .chain()
      .focus()
      .insertTable({ 
        rows: tableRows, 
        cols: tableCols, 
        withHeaderRow: tableWithHeaderRow 
      })
      .run();
    setIsTableDialogOpen(false);
  };

  const addColumnBefore = () => {
    editor.chain().focus().addColumnBefore().run();
  };

  const addColumnAfter = () => {
    editor.chain().focus().addColumnAfter().run();
  };

  const deleteColumn = () => {
    editor.chain().focus().deleteColumn().run();
  };

  const addRowBefore = () => {
    editor.chain().focus().addRowBefore().run();
  };

  const addRowAfter = () => {
    editor.chain().focus().addRowAfter().run();
  };

  const deleteRow = () => {
    editor.chain().focus().deleteRow().run();
  };

  const deleteTable = () => {
    editor.chain().focus().deleteTable().run();
  };

  const mergeOrSplitCells = () => {
    const { selection } = editor.state;
    const isCellSelection = selection.ranges && selection.ranges.length > 0;
    if (isCellSelection) {
      editor.chain().focus().mergeCells().run();
    } else {
      editor.chain().focus().splitCell().run();
    }
  };

  const toggleHeaderCell = () => {
    editor.chain().focus().toggleHeaderCell().run();
  };

  const handleMarkdownImport = () => {
    if (markdownContent.trim() && editor) {
      const html = markdownToHtml(markdownContent);
      editor.commands.setContent(html);
      setIsMarkdownDialogOpen(false);
      setMarkdownContent('');
    }
  };

  const handleMarkdownExport = () => {
    if (editor) {
      const html = editor.getHTML();
      const markdown = htmlToMarkdown(html);
      setMarkdownContent(markdown);
      setMarkdownMode('export');
      setIsMarkdownDialogOpen(true);
    }
  };

  return (
    <div className="border rounded-t-md bg-background p-1 space-y-1">
      <div className="flex flex-wrap gap-1 items-center">
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('bold')}
              onPressedChange={() => editor.chain().focus().toggleBold().run()}
              aria-label="Bold"
            >
              <Bold className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Bold</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('italic')}
              onPressedChange={() => editor.chain().focus().toggleItalic().run()}
              aria-label="Italic"
            >
              <Italic className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Italic</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('underline')}
              onPressedChange={() => editor.chain().focus().toggleUnderline().run()}
              aria-label="Underline"
            >
              <UnderlineIcon className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Underline</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('strike')}
              onPressedChange={() => editor.chain().focus().toggleStrike().run()}
              aria-label="Strikethrough"
            >
              <Strikethrough className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Strikethrough</TooltipContent>
        </Tooltip>
        
        <Separator orientation="vertical" className="h-6" />
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('heading', { level: 1 })}
              onPressedChange={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              aria-label="Heading 1"
            >
              <Heading1 className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Heading 1</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('heading', { level: 2 })}
              onPressedChange={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              aria-label="Heading 2"
            >
              <Heading2 className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Heading 2</TooltipContent>
        </Tooltip>
        
        <Separator orientation="vertical" className="h-6" />
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('bulletList')}
              onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
              aria-label="Bullet List"
            >
              <List className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Bullet List</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('orderedList')}
              onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
              aria-label="Ordered List"
            >
              <ListOrdered className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Ordered List</TooltipContent>
        </Tooltip>
        
        <Separator orientation="vertical" className="h-6" />
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('codeBlock')}
              onPressedChange={() => editor.chain().focus().toggleCodeBlock().run()}
              aria-label="Code Block"
            >
              <Code className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Code Block</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive('blockquote')}
              onPressedChange={() => editor.chain().focus().toggleBlockquote().run()}
              aria-label="Blockquote"
            >
              <PanelLeft className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Blockquote</TooltipContent>
        </Tooltip>
        
        <Separator orientation="vertical" className="h-6" />
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive({ textAlign: 'left' })}
              onPressedChange={() => editor.chain().focus().setTextAlign('left').run()}
              aria-label="Align Left"
            >
              <AlignLeft className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Align Left</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive({ textAlign: 'center' })}
              onPressedChange={() => editor.chain().focus().setTextAlign('center').run()}
              aria-label="Align Center"
            >
              <AlignCenter className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Align Center</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive({ textAlign: 'right' })}
              onPressedChange={() => editor.chain().focus().setTextAlign('right').run()}
              aria-label="Align Right"
            >
              <AlignRight className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Align Right</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={editor.isActive({ textAlign: 'justify' })}
              onPressedChange={() => editor.chain().focus().setTextAlign('justify').run()}
              aria-label="Align Justify"
            >
              <AlignJustify className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Align Justify</TooltipContent>
        </Tooltip>
      </div>
      
      <Separator />
      
      <div className="flex flex-wrap gap-1 items-center">
        {/* Link Dialog */}
        <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              variant="outline" 
              size="sm" 
              className={editor.isActive('link') ? 'bg-muted' : ''}
            >
              <LinkIcon className="h-4 w-4 mr-1" />
              <span>Link</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Insert Link</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <Label htmlFor="link-url">URL</Label>
              <Input 
                id="link-url" 
                value={linkUrl} 
                onChange={(e) => setLinkUrl(e.target.value)} 
                placeholder="https://example.com" 
                className="mt-2"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsLinkDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleLinkSubmit}>Insert</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Image Dialog */}
        <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <ImageIcon className="h-4 w-4 mr-1" />
              <span>Image</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Insert Image</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <div className="flex border-b mb-4">
                <button
                  className={`px-4 py-2 ${imageTab === 'url' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                  onClick={() => setImageTab('url')}
                >
                  URL
                </button>
                <button
                  className={`px-4 py-2 ${imageTab === 'upload' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                  onClick={() => setImageTab('upload')}
                >
                  Upload
                </button>
              </div>
              
              {imageTab === 'url' ? (
                <div>
                  <Label htmlFor="image-url">Image URL</Label>
                  <Input 
                    id="image-url" 
                    value={imageUrl} 
                    onChange={(e) => setImageUrl(e.target.value)} 
                    placeholder="https://example.com/image.jpg" 
                    className="mt-2"
                  />
                </div>
              ) : (
                <div>
                  <Label htmlFor="image-file">Upload Image</Label>
                  <div className="mt-2">
                    <Input 
                      id="image-file" 
                      type="file" 
                      accept="image/*"
                      onChange={handleFileChange} 
                      className="mt-2"
                    />
                  </div>
                  {imageFile && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Selected: {imageFile.name} ({Math.round(imageFile.size / 1024)} KB)
                    </p>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setIsImageDialogOpen(false);
                setImageUrl('');
                setImageFile(null);
              }}>Cancel</Button>
              <Button 
                onClick={handleImageSubmit} 
                disabled={isUploading || (imageTab === 'url' ? !imageUrl : !imageFile)}
              >
                {isUploading ? 'Uploading...' : 'Insert'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Table Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <TableIcon className="h-4 w-4 mr-1" />
              <span>Table</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <Dialog open={isTableDialogOpen} onOpenChange={setIsTableDialogOpen}>
              <DialogTrigger asChild>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  Insert Table
                </DropdownMenuItem>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Insert Table</DialogTitle>
                </DialogHeader>
                <div className="py-4 space-y-4">
                  <div>
                    <Label htmlFor="table-rows">Rows</Label>
                    <Input 
                      id="table-rows"
                      type="number"
                      min="1"
                      max="10"
                      value={tableRows} 
                      onChange={(e) => setTableRows(parseInt(e.target.value))} 
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="table-cols">Columns</Label>
                    <Input 
                      id="table-cols"
                      type="number"
                      min="1"
                      max="10"
                      value={tableCols} 
                      onChange={(e) => setTableCols(parseInt(e.target.value))} 
                      className="mt-2"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="header-row"
                      checked={tableWithHeaderRow}
                      onChange={(e) => setTableWithHeaderRow(e.target.checked)}
                    />
                    <Label htmlFor="header-row">Include header row</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsTableDialogOpen(false)}>Cancel</Button>
                  <Button onClick={addTable}>Insert</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            {editor.can().addColumnBefore() && (
              <DropdownMenuItem onSelect={addColumnBefore}>
                Add Column Before
              </DropdownMenuItem>
            )}
            
            {editor.can().addColumnAfter() && (
              <DropdownMenuItem onSelect={addColumnAfter}>
                Add Column After
              </DropdownMenuItem>
            )}
            
            {editor.can().deleteColumn() && (
              <DropdownMenuItem onSelect={deleteColumn}>
                Delete Column
              </DropdownMenuItem>
            )}
            
            {editor.can().addRowBefore() && (
              <DropdownMenuItem onSelect={addRowBefore}>
                Add Row Before
              </DropdownMenuItem>
            )}
            
            {editor.can().addRowAfter() && (
              <DropdownMenuItem onSelect={addRowAfter}>
                Add Row After
              </DropdownMenuItem>
            )}
            
            {editor.can().deleteRow() && (
              <DropdownMenuItem onSelect={deleteRow}>
                Delete Row
              </DropdownMenuItem>
            )}
            
            {editor.can().toggleHeaderCell() && (
              <DropdownMenuItem onSelect={toggleHeaderCell}>
                Toggle Header Cell
              </DropdownMenuItem>
            )}
            
            {editor.can().mergeCells() && (
              <DropdownMenuItem onSelect={mergeOrSplitCells}>
                Merge or Split Cells
              </DropdownMenuItem>
            )}
            
            {editor.can().deleteTable() && (
              <DropdownMenuItem onSelect={deleteTable} className="text-red-500">
                Delete Table
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        
        {/* Markdown Dialog */}
        <Dialog open={isMarkdownDialogOpen} onOpenChange={setIsMarkdownDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                {markdownMode === 'import' ? 'Import Markdown' : 'Export as Markdown'}
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              {markdownMode === 'import' ? (
                <div>
                  <Label htmlFor="markdown-content">Paste Markdown content below</Label>
                  <textarea
                    id="markdown-content"
                    value={markdownContent}
                    onChange={(e) => setMarkdownContent(e.target.value)}
                    className="w-full min-h-[300px] border rounded-md p-2 mt-2 font-mono text-sm"
                    placeholder="# Your Markdown content here..."
                  />
                </div>
              ) : (
                <div>
                  <div className="flex justify-end mb-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(markdownContent);
                      }}
                    >
                      Copy to Clipboard
                    </Button>
                  </div>
                  <textarea
                    readOnly
                    value={markdownContent}
                    className="w-full min-h-[300px] border rounded-md p-2 bg-muted/20 font-mono text-sm"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsMarkdownDialogOpen(false)}>
                Close
              </Button>
              {markdownMode === 'import' && (
                <Button onClick={handleMarkdownImport}>Import</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                setMarkdownMode('import');
                setMarkdownContent('');
                setIsMarkdownDialogOpen(true);
              }}
            >
              <FileUp className="h-4 w-4 mr-1" />
              <span>Import MD</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Import Markdown</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleMarkdownExport}
            >
              <FileDown className="h-4 w-4 mr-1" />
              <span>Export MD</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Export as Markdown</TooltipContent>
        </Tooltip>
        
        <Separator orientation="vertical" className="h-6 mx-1" />
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={() => editor.chain().focus().undo().run()}>
              <Undo className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Undo</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={() => editor.chain().focus().redo().run()}>
              <Redo className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Redo</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};

export function TipTapEditor({
  content,
  onChange,
  placeholder = 'Write your content here...',
  autofocus = false,
  onSave,
  minLength = 0,
  maxLength = 50000,
  onValidationError,
}: TipTapEditorProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [contentLength, setContentLength] = useState(0);
  const [isContentValid, setIsContentValid] = useState(true);

  // Function to sanitize HTML and prevent XSS attacks
  const sanitizeContent = useCallback((html: string): string => {
    return DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true },
      ALLOWED_TAGS: [
        'p', 'br', 'strong', 'em', 'u', 's', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'hr', 'table', 'thead',
        'tbody', 'tr', 'th', 'td', 'img', 'a', 'span', 'div'
      ],
      ALLOWED_ATTR: [
        'href', 'target', 'rel', 'src', 'alt', 'class', 'style', 'data-align'
      ],
      FORBID_CONTENTS: ['script', 'style', 'iframe', 'form', 'input', 'object', 'embed']
    });
  }, []);

  // Function to validate content
  const validateContent = useCallback((html: string): boolean => {
    if (!html) return minLength === 0;
    
    // Strip HTML tags to count actual text length
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    const length = textContent.trim().length;
    
    setContentLength(length);
    
    const isValid = length >= minLength && length <= maxLength;
    
    if (!isValid && onValidationError) {
      if (length < minLength) {
        onValidationError(`Content must be at least ${minLength} characters`);
      } else if (length > maxLength) {
        onValidationError(`Content must be less than ${maxLength} characters`);
      }
    }
    
    return isValid;
  }, [minLength, maxLength, onValidationError]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder,
      }),
      Image.configure({
        allowBase64: true,
        inline: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Typography,
      CodeBlockLowlight.configure({
        lowlight,
      }),
    ],
    content,
    autofocus,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const sanitized = sanitizeContent(html);
      const isValid = validateContent(sanitized);
      
      setIsContentValid(isValid);
      onChange(sanitized);
    },
  });

  // Prevent hydration issues
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        if (onSave) onSave();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onSave]);

  if (!isMounted) {
    return null;
  }

  return (
    <div className="border rounded-md">
      <MenuBar editor={editor} />
      <EditorContent 
        editor={editor} 
        className="p-4 min-h-[300px] prose prose-sm max-w-none focus:outline-none"
      />
      
      <div className="flex justify-between p-2 border-t bg-muted/20">
        <div className="text-sm text-muted-foreground">
          {contentLength > 0 && (
            <span className={contentLength > maxLength ? 'text-red-500' : ''}>
              {contentLength} / {maxLength} characters
            </span>
          )}
        </div>
        
        {onSave && (
          <Button 
            onClick={onSave} 
            size="sm"
            disabled={!isContentValid}
          >
            <Save className="h-4 w-4 mr-1" />
            Save
          </Button>
        )}
      </div>
    </div>
  );
} 