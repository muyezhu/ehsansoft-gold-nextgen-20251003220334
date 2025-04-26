'use client';

import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { TagManager, Tag } from '@/components/ui/tag/TagSystem';
import { toast } from '@/components/ui/use-toast';

// Sample category data
const TAG_CATEGORIES = [
  'Blog',
  'Product',
  'Marketing',
  'Support',
  'System'
];

// Sample tags for demo
const INITIAL_TAGS: Tag[] = [
  { 
    id: '1', 
    name: 'Gold Market', 
    category: 'Blog',
    description: 'Articles about gold market trends'
  },
  { 
    id: '2', 
    name: 'Investment', 
    category: 'Blog',
    description: 'Content related to investment strategies'
  },
  { 
    id: '3', 
    name: 'XAU', 
    category: 'Product',
    description: 'Gold-specific content'
  },
  { 
    id: '4', 
    name: 'XAG', 
    category: 'Product',
    description: 'Silver-specific content'
  },
  { 
    id: '5', 
    name: 'Newsletter', 
    category: 'Marketing',
    description: 'Content for newsletters'
  },
  { 
    id: '6', 
    name: 'Promotion', 
    category: 'Marketing',
    description: 'Promotional content'
  },
  { 
    id: '7', 
    name: 'FAQ', 
    category: 'Support',
    description: 'Frequently asked questions'
  },
  { 
    id: '8', 
    name: 'Tutorial', 
    category: 'Support',
    description: 'How-to guides and tutorials'
  }
];

export default function TagsAdminPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  
  // Initialize tags
  useEffect(() => {
    // In a real app, we would fetch tags from an API
    // For the demo, we'll use the sample data
    setTags(INITIAL_TAGS);
  }, []);
  
  // Add a new tag
  const handleAddTag = (tagName: string, category?: string) => {
    const newTag: Tag = {
      id: uuidv4(),
      name: tagName,
      category,
      description: ''
    };
    
    setTags(prev => [...prev, newTag]);
    toast({
      title: 'Tag Created',
      description: `Tag "${tagName}" has been created successfully.`
    });
  };
  
  // Update an existing tag
  const handleUpdateTag = (updatedTag: Tag) => {
    setTags(prev => 
      prev.map(tag => tag.id === updatedTag.id ? updatedTag : tag)
    );
    toast({
      title: 'Tag Updated',
      description: `Tag "${updatedTag.name}" has been updated successfully.`
    });
  };
  
  // Delete a tag
  const handleDeleteTag = (id: string) => {
    const tagToDelete = tags.find(tag => tag.id === id);
    
    setTags(prev => prev.filter(tag => tag.id !== id));
    
    if (tagToDelete) {
      toast({
        title: 'Tag Deleted',
        description: `Tag "${tagToDelete.name}" has been deleted.`,
        variant: 'destructive'
      });
    }
  };
  
  return (
    <div className="container py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tag Management</h1>
        <p className="text-muted-foreground">
          Create, edit, and organize tags for content categorization
        </p>
      </div>
      
      <TagManager 
        tags={tags}
        onAddTag={handleAddTag}
        onUpdateTag={handleUpdateTag}
        onDeleteTag={handleDeleteTag}
        categories={TAG_CATEGORIES}
      />
    </div>
  );
} 