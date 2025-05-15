"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Typography from '@tiptap/extension-typography';
import { lowlight } from 'lowlight/lib/core';
import { marked } from 'marked';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bold, 
  Italic, 
  Code, 
  List, 
  ListOrdered, 
  Heading1, 
  Heading2, 
  Heading3, 
  Quote, 
  Undo, 
  Redo, 
  Link as LinkIcon, 
  Image as ImageIcon,
  Save,
  Eye,
  FileText,
  X,
  ArrowLeft,
  Clock
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import TagInput from '@/components/admin/TagInput';
import ImageUpload from '@/components/admin/ImageUpload';

// Content types
enum ContentType {
  PAGE = 'PAGE',
  BLOG = 'BLOG',
  HELP = 'HELP',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
  FAQ = 'FAQ',
}

// Content status
enum ContentStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
  SCHEDULED = 'SCHEDULED',
}

// Content item interface
interface ContentItem {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  type: ContentType;
  status: ContentStatus;
  isPublic: boolean;
  tags: string[];
  authorId?: string;
  authorName?: string;
  createdAt?: Date;
  updatedAt?: Date;
  publishedAt?: Date | null;
  scheduledAt?: Date | null;
  featuredImage: string | null;
}

export default function CMSEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const contentId = searchParams.get('id');
  
  // State for content
  const [content, setContent] = useState<ContentItem>({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    type: ContentType.BLOG,
    status: ContentStatus.DRAFT,
    isPublic: true,
    tags: [],
    featuredImage: null,
  });
  
  const [activeTab, setActiveTab] = useState('editor');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [confirmLeaveDialog, setConfirmLeaveDialog] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [markdownContent, setMarkdownContent] = useState('');
  
  // Initialize TipTap editor
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Image.configure({
        allowBase64: true,
        HTMLAttributes: {
          class: 'rounded-md max-w-full',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-500 underline',
        },
      }),
      Placeholder.configure({
        placeholder: 'Write your content here...',
      }),
      CodeBlockLowlight.configure({
        lowlight,
      }),
      Typography,
    ],
    content: '',
    onUpdate: ({ editor }) => {
      setContent(prev => ({ ...prev, content: editor.getHTML() }));
      setMarkdownContent(editor.getText());
      setHasUnsavedChanges(true);
    },
  });
  
  // Fetch content when editing existing item
  useEffect(() => {
    if (contentId) {
      fetchContent(contentId);
    }
  }, [contentId]);
  
  // Handle browser navigation/refresh with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);
  
  // Fetch content for editing
  const fetchContent = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/admin/cms/${id}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch content');
      }
      
      const data = await response.json();
      setContent(data);
      
      // Update editor content
      if (editor) {
        editor.commands.setContent(data.content);
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching content:', error);
      toast({
        title: 'Error',
        description: 'Failed to load content for editing.',
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };
  
  // Handle title change and auto-generate slug
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    setContent(prev => ({ ...prev, title }));
    
    // Auto-generate slug if user hasn't manually edited it yet
    if (!content.slug || content.slug === createSlug(content.title)) {
      setContent(prev => ({ ...prev, slug: createSlug(title) }));
    }
    
    setHasUnsavedChanges(true);
  };
  
  // Create slug from title
  const createSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove non-word chars
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
      .trim();
  };
  
  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setContent(prev => ({ ...prev, [name]: value }));
    setHasUnsavedChanges(true);
  };
  
  // Handle select changes
  const handleSelectChange = (name: string, value: string) => {
    setContent(prev => ({ ...prev, [name]: value }));
    setHasUnsavedChanges(true);
  };
  
  // Handle tags change
  const handleTagsChange = (tags: string[]) => {
    setContent(prev => ({ ...prev, tags }));
    setHasUnsavedChanges(true);
  };
  
  // Handle featured image upload
  const handleImageUpload = (imageUrl: string) => {
    setContent(prev => ({ ...prev, featuredImage: imageUrl }));
    setHasUnsavedChanges(true);
    toast({
      title: 'Success',
      description: 'Featured image has been uploaded.',
    });
  };
  
  // Handle adding an image to the editor
  const addImage = (url: string) => {
    if (editor) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };
  
  // Save content function
  const saveContent = async (status?: ContentStatus) => {
    setIsSaving(true);
    
    try {
      // Prepare data - ensuring HTML content is converted to markdown for MDX compatibility
      const data = {
        ...content,
        status: status || content.status,
        // We can keep HTML content as is, since we're using MDXRemote which can render HTML
        // If using pure MDX, we would need to convert HTML to markdown here
      };
      
      // If scheduled status, set scheduledAt date
      if (data.status === ContentStatus.SCHEDULED && !data.scheduledAt) {
        if (!scheduledDate || !scheduledTime) {
          toast({
            title: 'Scheduling Error',
            description: 'Please select both date and time for scheduling',
            variant: 'destructive',
          });
          setIsSaving(false);
          return;
        }
        
        const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);
        data.scheduledAt = scheduledDateTime;
      }
      
      // API endpoint and method based on edit or create
      const endpoint = contentId ? `/api/admin/cms/${contentId}` : '/api/admin/cms';
      const method = contentId ? 'PUT' : 'POST';
      
      // Submit to API
      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error('Failed to save content');
      }
      
      const savedContent = await response.json();
      
      // Update state
      setContent(savedContent);
      setHasUnsavedChanges(false);
      
      toast({
        title: `Content ${contentId ? 'updated' : 'created'}`,
        description: `Successfully ${contentId ? 'updated' : 'created'} "${savedContent.title}"`,
      });
      
      // If this was a new content, redirect to edit URL
      if (!contentId) {
        router.push(`/admin/cms/editor?id=${savedContent.id}`);
      }
    } catch (error) {
      console.error('Error saving content:', error);
      toast({
        title: 'Save failed',
        description: 'There was an error saving your content. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  // Handle preview button
  const handlePreview = () => {
    setActiveTab('preview');
  };
  
  // Handle editor toolbar actions
  const handleBold = () => editor?.chain().focus().toggleBold().run();
  const handleItalic = () => editor?.chain().focus().toggleItalic().run();
  const handleCode = () => editor?.chain().focus().toggleCode().run();
  const handleBulletList = () => editor?.chain().focus().toggleBulletList().run();
  const handleOrderedList = () => editor?.chain().focus().toggleOrderedList().run();
  const handleH1 = () => editor?.chain().focus().toggleHeading({ level: 1 }).run();
  const handleH2 = () => editor?.chain().focus().toggleHeading({ level: 2 }).run();
  const handleH3 = () => editor?.chain().focus().toggleHeading({ level: 3 }).run();
  const handleBlockquote = () => editor?.chain().focus().toggleBlockquote().run();
  const handleUndo = () => editor?.chain().focus().undo().run();
  const handleRedo = () => editor?.chain().focus().redo().run();
  
  // Handle link dialog
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  
  const handleOpenLinkDialog = () => {
    setLinkUrl('');
    // Get selected text as default link text
    setLinkText(editor?.state.selection.empty ? '' : editor?.state.doc.textBetween(
      editor.state.selection.from,
      editor.state.selection.to,
      ' '
    ) || '');
    setIsLinkDialogOpen(true);
  };
  
  const handleAddLink = () => {
    if (editor) {
      if (linkText && !editor.state.selection.content().size) {
        // Insert new link with text
        editor
          .chain()
          .focus()
          .insertContent(`<a href="${linkUrl}">${linkText}</a>`)
          .run();
      } else {
        // Create link from selection
        editor
          .chain()
          .focus()
          .extendMarkRange('link')
          .setLink({ href: linkUrl })
          .run();
      }
    }
    setIsLinkDialogOpen(false);
  };
  
  // Handle image dialog
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  
  const handleOpenImageDialog = () => {
    setImageUrl('');
    setImageAlt('');
    setIsImageDialogOpen(true);
  };
  
  const handleAddImage = () => {
    if (editor && imageUrl) {
      editor
        .chain()
        .focus()
        .setImage({ src: imageUrl, alt: imageAlt })
        .run();
    }
    setIsImageDialogOpen(false);
  };
  
  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={() => setConfirmLeaveDialog(true)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Content List
          </Button>
          <h1 className="text-2xl font-bold">
            {contentId ? 'Edit Content' : 'Create New Content'}
          </h1>
        </div>
        
        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={() => saveContent()}
            disabled={isSaving}
          >
            <Save className="mr-2 h-4 w-4" />
            Save Draft
          </Button>
          
          <Button
            variant="default"
            onClick={() => saveContent(ContentStatus.PUBLISHED)}
            disabled={isSaving}
          >
            <Eye className="mr-2 h-4 w-4" />
            Publish
          </Button>
          
          <Button
            variant="outline"
            onClick={() => setIsScheduleDialogOpen(true)}
            disabled={isSaving}
          >
            <Clock className="mr-2 h-4 w-4" />
            Schedule
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main content editor */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  name="title"
                  value={content.title}
                  onChange={handleTitleChange}
                  placeholder="Enter title"
                  className="mb-2"
                />
              </div>
              
              <div>
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  name="slug"
                  value={content.slug}
                  onChange={handleInputChange}
                  placeholder="url-friendly-slug"
                  className="mb-2"
                />
                <p className="text-xs text-muted-foreground">
                  This will be used in the URL: /{content.type?.toLowerCase()}/{content.slug}
                </p>
              </div>
              
              <div>
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  name="excerpt"
                  value={content.excerpt}
                  onChange={handleInputChange}
                  placeholder="Brief summary of the content"
                  className="mb-2"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Editor</CardTitle>
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="editor">Editor</TabsTrigger>
                  <TabsTrigger value="preview">Preview</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <Separator />
            
            {/* Editor toolbar */}
            <div className="flex flex-wrap gap-1 p-2 bg-muted/20">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBold}
                className={editor?.isActive('bold') ? 'bg-muted' : ''}
              >
                <Bold className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleItalic}
                className={editor?.isActive('italic') ? 'bg-muted' : ''}
              >
                <Italic className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCode}
                className={editor?.isActive('code') ? 'bg-muted' : ''}
              >
                <Code className="h-4 w-4" />
              </Button>
              <Separator orientation="vertical" className="mx-1 h-8" />
              <Button
                variant="ghost"
                size="sm"
                onClick={handleH1}
                className={editor?.isActive('heading', { level: 1 }) ? 'bg-muted' : ''}
              >
                <Heading1 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleH2}
                className={editor?.isActive('heading', { level: 2 }) ? 'bg-muted' : ''}
              >
                <Heading2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleH3}
                className={editor?.isActive('heading', { level: 3 }) ? 'bg-muted' : ''}
              >
                <Heading3 className="h-4 w-4" />
              </Button>
              <Separator orientation="vertical" className="mx-1 h-8" />
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBulletList}
                className={editor?.isActive('bulletList') ? 'bg-muted' : ''}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleOrderedList}
                className={editor?.isActive('orderedList') ? 'bg-muted' : ''}
              >
                <ListOrdered className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBlockquote}
                className={editor?.isActive('blockquote') ? 'bg-muted' : ''}
              >
                <Quote className="h-4 w-4" />
              </Button>
              <Separator orientation="vertical" className="mx-1 h-8" />
              <Button
                variant="ghost"
                size="sm"
                onClick={handleOpenLinkDialog}
              >
                <LinkIcon className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleOpenImageDialog}
              >
                <ImageIcon className="h-4 w-4" />
              </Button>
              <Separator orientation="vertical" className="mx-1 h-8" />
              <Button
                variant="ghost"
                size="sm"
                onClick={handleUndo}
              >
                <Undo className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRedo}
              >
                <Redo className="h-4 w-4" />
              </Button>
            </div>
            
            <CardContent className="pt-4">
              <TabsContent value="editor" className="min-h-[400px]">
                <EditorContent editor={editor} className="prose max-w-none min-h-[400px] p-4 border rounded-md" />
              </TabsContent>
              <TabsContent value="preview">
                <div className="prose max-w-none min-h-[400px] p-4 border rounded-md">
                  <div dangerouslySetInnerHTML={{ __html: content.content }} />
                </div>
              </TabsContent>
            </CardContent>
          </Card>
        </div>
        
        {/* Sidebar options */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="type">Content Type</Label>
                <Select
                  value={content.type}
                  onValueChange={(value) => handleSelectChange('type', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select content type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ContentType.PAGE}>Page</SelectItem>
                    <SelectItem value={ContentType.BLOG}>Blog Post</SelectItem>
                    <SelectItem value={ContentType.HELP}>Help Article</SelectItem>
                    <SelectItem value={ContentType.ANNOUNCEMENT}>Announcement</SelectItem>
                    <SelectItem value={ContentType.FAQ}>FAQ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={content.status}
                  onValueChange={(value) => handleSelectChange('status', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ContentStatus.DRAFT}>Draft</SelectItem>
                    <SelectItem value={ContentStatus.PUBLISHED}>Published</SelectItem>
                    <SelectItem value={ContentStatus.SCHEDULED}>Scheduled</SelectItem>
                    <SelectItem value={ContentStatus.ARCHIVED}>Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="isPublic"
                  checked={content.isPublic}
                  onCheckedChange={(checked) => setContent(prev => ({ ...prev, isPublic: checked }))}
                />
                <Label htmlFor="isPublic">Public</Label>
              </div>
              
              <div>
                <Label>Tags</Label>
                <TagInput
                  tags={content.tags}
                  onChange={handleTagsChange}
                />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Featured Image</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUpload
                currentImage={content.featuredImage}
                onImageUploaded={handleImageUpload}
              />
            </CardContent>
          </Card>
          
          {contentId && (
            <Card>
              <CardHeader>
                <CardTitle>Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Created</span>
                  <span className="text-sm">
                    {content.createdAt ? new Date(content.createdAt).toLocaleString() : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Last modified</span>
                  <span className="text-sm">
                    {content.updatedAt ? new Date(content.updatedAt).toLocaleString() : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge>
                    {content.status}
                  </Badge>
                </div>
                {content.publishedAt && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Published</span>
                    <span className="text-sm">
                      {new Date(content.publishedAt).toLocaleString()}
                    </span>
                  </div>
                )}
                {content.scheduledAt && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Scheduled</span>
                    <span className="text-sm">
                      {new Date(content.scheduledAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      
      {/* Link Dialog */}
      <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert Link</DialogTitle>
            <DialogDescription>
              Add a link to your content.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="linkText">Link Text</Label>
              <Input
                id="linkText"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                placeholder="Text to display"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="linkUrl">URL</Label>
              <Input
                id="linkUrl"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLinkDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddLink}>
              Insert Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Image Dialog */}
      <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert Image</DialogTitle>
            <DialogDescription>
              Add an image to your content.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="imageUrl">Image URL</Label>
              <Input
                id="imageUrl"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/image.jpg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="imageAlt">Alt Text</Label>
              <Input
                id="imageAlt"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Image description"
              />
            </div>
            <div className="space-y-2">
              <Label>Upload Image</Label>
              <ImageUpload
                onImageUploaded={(url) => {
                  setImageUrl(url);
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsImageDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddImage} disabled={!imageUrl}>
              Insert Image
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Schedule Dialog */}
      <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Publication</DialogTitle>
            <DialogDescription>
              Choose when to publish this content.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="scheduledDate">Date</Label>
              <Input
                id="scheduledDate"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scheduledTime">Time</Label>
              <Input
                id="scheduledTime"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsScheduleDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => saveContent(ContentStatus.SCHEDULED)}
              disabled={!scheduledDate || !scheduledTime || isSaving}
            >
              Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Confirmation Dialog for Leaving */}
      <AlertDialog open={confirmLeaveDialog} onOpenChange={setConfirmLeaveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes that will be lost if you leave this page.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmLeaveDialog(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => router.push('/admin/cms')}>
              Discard changes and leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
} 