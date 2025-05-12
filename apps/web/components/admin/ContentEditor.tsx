'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TipTapEditor } from '../editor/TipTapEditor';

interface ContentData {
  id?: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  type: string;
  status: string;
  author_id?: string;
  published_at?: string | null;
  scheduled_at?: string | null;
  tags: string[];
  metadata?: {
    featured_image?: string;
    seo_title?: string;
    seo_description?: string;
    [key: string]: any;
  };
}

interface EditorProps {
  content?: ContentData;
  isEditMode?: boolean;
}

export default function ContentEditor({ content, isEditMode = false }: EditorProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('content');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Form state
  const [formData, setFormData] = useState<ContentData>({
    id: '',
    title: '',
    slug: '',
    content: '',
    excerpt: '',
    type: 'BLOG_POST',
    status: 'DRAFT',
    tags: [],
    metadata: {
      featured_image: '',
      seo_title: '',
      seo_description: '',
    },
  });
  
  const [tagInput, setTagInput] = useState('');
  
  // Initialize form with existing content if in edit mode
  useEffect(() => {
    if (content && isEditMode) {
      setFormData({
        id: content.id || '',
        title: content.title || '',
        slug: content.slug || '',
        content: content.content || '',
        excerpt: content.excerpt || '',
        type: content.type || 'BLOG_POST',
        status: content.status || 'DRAFT',
        author_id: content.author_id || '',
        published_at: content.published_at || null,
        scheduled_at: content.scheduled_at || null,
        tags: content.tags || [],
        metadata: {
          featured_image: content.metadata?.featured_image || '',
          seo_title: content.metadata?.seo_title || '',
          seo_description: content.metadata?.seo_description || '',
          ...content.metadata,
        },
      });
    }
  }, [content, isEditMode]);
  
  // Handle form input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  
  // Handle metadata changes
  const handleMetadataChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        [name]: value,
      },
    }));
  };
  
  // Generate slug from title
  const generateSlug = (title: string): string => {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with a single one
      .trim();
  };
  
  // Handle title change and auto-generate slug
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      title: value,
      slug: prev.slug || generateSlug(value),
    }));
  };
  
  // Handle tag input
  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTagInput(e.target.value);
  };
  
  // Add a tag when enter is pressed
  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };
  
  // Add tag to the list
  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput('');
    }
  };
  
  // Remove tag from the list
  const removeTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    
    try {
      const apiUrl = isEditMode
        ? '/api/admin/content'
        : '/api/admin/content';
      
      const method = isEditMode ? 'PUT' : 'POST';
      
      const response = await fetch(apiUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save content');
      }
      
      const result = await response.json();
      
      setSuccessMessage('Content saved successfully!');
      
      // Redirect after a short delay
      setTimeout(() => {
        router.push('/admin/content');
        router.refresh();
      }, 1500);
    } catch (error) {
      console.error('Error saving content:', error);
      setErrorMessage(error instanceof Error ? error.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle content preview
  const handlePreview = () => {
    // Open in a new tab if we have a slug
    if (formData.slug) {
      window.open(`/content/${formData.slug}`, '_blank');
    }
  };
  
  return (
    <div className="w-full">
      {errorMessage && (
        <div className="error-alert bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {errorMessage}
        </div>
      )}
      
      {successMessage && (
        <div className="success-alert bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {successMessage}
        </div>
      )}
      
      <div className="mt-6">
        <div className="rounded-md border">
          <div className="flex items-center border-b px-4">
            <div className="flex items-center space-x-1">
              <button
                type="button"
                className={`px-3 py-2 text-sm font-medium ${activeTab === 'content' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                onClick={() => setActiveTab('content')}
              >
                Content
              </button>
              <button
                type="button"
                className={`px-3 py-2 text-sm font-medium ${activeTab === 'seo' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                onClick={() => setActiveTab('seo')}
              >
                SEO
              </button>
              <button
                type="button"
                className={`px-3 py-2 text-sm font-medium ${activeTab === 'settings' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                onClick={() => setActiveTab('settings')}
              >
                Settings
              </button>
            </div>
          </div>

          <div className="p-4">
            {activeTab === 'content' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="title" className="text-sm font-medium">
                    Title
                  </label>
                  <input
                    id="title"
                    name="title"
                    value={formData.title || ''}
                    onChange={handleChange}
                    onBlur={generateSlug}
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="Enter title"
                  />
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="slug" className="text-sm font-medium">
                    Slug
                  </label>
                  <input
                    id="slug"
                    name="slug"
                    value={formData.slug || ''}
                    onChange={handleChange}
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="enter-slug"
                  />
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="content" className="text-sm font-medium">
                    Content
                  </label>
                  <TipTapEditor
                    content={formData.content || ''}
                    onChange={(value) => setFormData({ ...formData, content: value })}
                    placeholder="Write your content here..."
                    autofocus={false}
                  />
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="excerpt" className="text-sm font-medium">
                    Excerpt
                  </label>
                  <textarea
                    id="excerpt"
                    name="excerpt"
                    value={formData.excerpt || ''}
                    onChange={handleChange}
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="Brief summary of the content"
                    rows={3}
                  />
                </div>
              </div>
            )}
            
            {activeTab === 'seo' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="seo_title" className="text-sm font-medium">
                    SEO Title
                  </label>
                  <input
                    id="seo_title"
                    name="seo_title"
                    value={formData.metadata?.seo_title || ''}
                    onChange={handleMetadataChange}
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="SEO-optimized title (defaults to content title)"
                  />
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="seo_description" className="text-sm font-medium">
                    SEO Description
                  </label>
                  <textarea
                    id="seo_description"
                    name="seo_description"
                    value={formData.metadata?.seo_description || ''}
                    onChange={handleMetadataChange}
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="SEO-optimized description"
                    rows={3}
                  />
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="featured_image" className="text-sm font-medium">
                    Featured Image URL
                  </label>
                  <input
                    id="featured_image"
                    name="featured_image"
                    value={formData.metadata?.featured_image || ''}
                    onChange={handleMetadataChange}
                    className="w-full rounded-md border p-2 text-sm"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
              </div>
            )}
            
            {activeTab === 'settings' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="type" className="text-sm font-medium">
                    Content Type
                  </label>
                  <select
                    id="type"
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full rounded-md border p-2 text-sm"
                  >
                    <option value="BLOG_POST">Blog Post</option>
                    <option value="NEWS">News</option>
                    <option value="FAQ">FAQ</option>
                    <option value="STATIC_PAGE">Static Page</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="status" className="text-sm font-medium">
                    Status
                  </label>
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full rounded-md border p-2 text-sm"
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
                
                {formData.status === 'SCHEDULED' && (
                  <div className="space-y-2">
                    <label htmlFor="scheduled_at" className="text-sm font-medium">
                      Schedule Date
                    </label>
                    <input
                      type="datetime-local"
                      id="scheduled_at"
                      name="scheduled_at"
                      value={formData.scheduled_at || ''}
                      onChange={handleChange}
                      className="w-full rounded-md border p-2 text-sm"
                    />
                  </div>
                )}
                
                <div className="space-y-2">
                  <label htmlFor="tags" className="text-sm font-medium">
                    Tags
                  </label>
                  <div className="flex">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={handleTagInputChange}
                      onKeyDown={handleTagInputKeyDown}
                      className="flex-1 rounded-l-md border p-2 text-sm"
                      placeholder="Add a tag"
                    />
                    <button
                      type="button"
                      onClick={addTag}
                      className="bg-primary text-white px-4 py-2 rounded-r-md hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                    >
                      Add
                    </button>
                  </div>
                  
                  {formData.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {formData.tags.map((tag) => (
                        <span 
                          key={tag} 
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary/10 text-primary"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeTag(tag)}
                            className="ml-2 inline-flex text-primary hover:text-primary/80 focus:outline-none"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="editor-actions mt-8 flex justify-end space-x-2">
        <button
          type="button"
          onClick={() => router.push('/admin/content')}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
        >
          Cancel
        </button>
        
        <button
          type="button"
          onClick={handlePreview}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
        >
          Preview
        </button>
        
        <button
          type="submit"
          disabled={isLoading}
          className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Saving...' : isEditMode ? 'Update' : 'Create'}
        </button>
      </div>
    </div>
  );
} 