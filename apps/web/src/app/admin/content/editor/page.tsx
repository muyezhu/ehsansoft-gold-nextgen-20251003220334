'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TipTapEditor } from '@/components/editor/TipTapEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/use-toast';

export default function ContentEditorPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const contentId = searchParams.get('id');
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [content, setContent] = useState({
    id: '',
    title: '',
    slug: '',
    content: '',
    type: 'ARTICLE',
    status: 'DRAFT'
  });

  const fetchContent = useCallback(async () => {
    if (!contentId) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/admin/content/${contentId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch content');
      }
      const data = await response.json();
      setContent(data);
    } catch (error) {
      console.error('Error fetching content:', error);
      toast({
        title: 'Error',
        description: 'Failed to load content',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [contentId]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setContent(prev => ({ ...prev, title: e.target.value }));
    
    // Auto-generate slug if it's a new content
    if (!contentId && !content.slug) {
      const slug = e.target.value
        .toLowerCase()
        .replace(/[^\w\s]/gi, '')
        .replace(/\s+/g, '-');
      setContent(prev => ({ ...prev, slug }));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const slug = e.target.value
      .toLowerCase()
      .replace(/[^\w\s-]/gi, '')
      .replace(/\s+/g, '-');
    setContent(prev => ({ ...prev, slug }));
  };

  const handleContentChange = (html: string) => {
    setContent(prev => ({ ...prev, content: html }));
  };

  const handleTypeChange = (value: string) => {
    setContent(prev => ({ ...prev, type: value }));
  };

  const handleStatusChange = (value: string) => {
    setContent(prev => ({ ...prev, status: value }));
  };

  const saveContent = async () => {
    if (!content.title || !content.slug || !content.content) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      const url = contentId 
        ? `/api/admin/content/${contentId}` 
        : '/api/admin/content';
      
      const method = contentId ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(content),
      });

      if (!response.ok) {
        throw new Error('Failed to save content');
      }

      const data = await response.json();
      
      toast({
        title: 'Success',
        description: 'Content saved successfully',
      });
      
      // Redirect to content list after successful save
      if (!contentId) {
        router.push(`/admin/content/editor?id=${data.id}`);
      }
    } catch (error) {
      console.error('Error saving content:', error);
      toast({
        title: 'Error',
        description: 'Failed to save content',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const goToList = () => {
    router.push('/admin/content');
  };

  return (
    <div className="container py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">
          {contentId ? 'Edit Content' : 'Create New Content'}
        </h1>
        <Button onClick={goToList} variant="outline">
          Back to List
        </Button>
      </div>

      <div className="grid gap-6 mb-6">
        <div className="grid gap-3">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={content.title}
            onChange={handleTitleChange}
            placeholder="Enter content title"
            disabled={isLoading}
          />
        </div>

        <div className="grid gap-3">
          <Label htmlFor="slug">Slug</Label>
          <Input
            id="slug"
            value={content.slug}
            onChange={handleSlugChange}
            placeholder="enter-slug-here"
            disabled={isLoading}
          />
          <p className="text-sm text-gray-500">
            This will be used in the URL: yoursite.com/content/<strong>{content.slug || 'slug'}</strong>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="grid gap-3">
            <Label htmlFor="type">Content Type</Label>
            <Select
              disabled={isLoading}
              value={content.type}
              onValueChange={handleTypeChange}
            >
              <SelectTrigger id="type">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ARTICLE">Article</SelectItem>
                <SelectItem value="PAGE">Page</SelectItem>
                <SelectItem value="BLOG_POST">Blog Post</SelectItem>
                <SelectItem value="FAQ">FAQ</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3">
            <Label htmlFor="status">Status</Label>
            <Select
              disabled={isLoading}
              value={content.status}
              onValueChange={handleStatusChange}
            >
              <SelectTrigger id="status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator className="my-4" />

        <div className="grid gap-3">
          <Label htmlFor="content">Content</Label>
          <div className="min-h-[500px]">
            <TipTapEditor
              content={content.content}
              onChange={handleContentChange}
              placeholder="Start writing your content here..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="outline" onClick={goToList}>
            Cancel
          </Button>
          <Button 
            onClick={saveContent} 
            disabled={isSaving || isLoading}
          >
            {isSaving ? 'Saving...' : 'Save Content'}
          </Button>
        </div>
      </div>
    </div>
  );
} 