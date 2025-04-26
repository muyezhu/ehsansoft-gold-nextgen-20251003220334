'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Search, Check, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface Tag {
  id: string;
  name: string;
  description?: string;
  color?: string;
  count?: number;
  category?: string;
}

interface TagProps {
  tag: Tag;
  onRemove?: (id: string) => void;
  interactive?: boolean;
}

export const TagItem: React.FC<TagProps> = ({ tag, onRemove, interactive = true }) => {
  return (
    <Badge 
      className={`mr-2 mb-2 ${interactive ? 'cursor-pointer' : ''}`}
      style={{ backgroundColor: tag.color || '#3b82f6' }}
    >
      {tag.name}
      {onRemove && (
        <button 
          onClick={() => onRemove(tag.id)} 
          className="ml-2 hover:text-white/80"
          aria-label={`Remove ${tag.name} tag`}
        >
          <X size={14} />
        </button>
      )}
    </Badge>
  );
};

interface TagInputProps {
  onAddTag: (tagName: string) => void;
  existingTags?: Tag[];
  placeholder?: string;
  className?: string;
  suggestedTags?: Tag[];
}

export const TagInput: React.FC<TagInputProps> = ({
  onAddTag,
  existingTags = [],
  placeholder = "Add a tag...",
  className,
  suggestedTags = []
}) => {
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    setShowSuggestions(e.target.value.length > 0);
  };

  const handleAddTag = () => {
    const trimmedValue = inputValue.trim();
    if (trimmedValue && !existingTags.some(tag => tag.name.toLowerCase() === trimmedValue.toLowerCase())) {
      onAddTag(trimmedValue);
      setInputValue('');
      setShowSuggestions(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (tagName: string) => {
    if (!existingTags.some(tag => tag.name.toLowerCase() === tagName.toLowerCase())) {
      onAddTag(tagName);
    }
    setInputValue('');
    setShowSuggestions(false);
  };

  const filteredSuggestions = suggestedTags.filter(tag => 
    tag.name.toLowerCase().includes(inputValue.toLowerCase()) &&
    !existingTags.some(existingTag => existingTag.name.toLowerCase() === tag.name.toLowerCase())
  );

  return (
    <div className={cn("relative w-full", className)}>
      <div className="flex w-full items-center space-x-2">
        <Input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => inputValue && setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          placeholder={placeholder}
          className="flex-1"
        />
        <Button 
          onClick={handleAddTag} 
          type="button" 
          size="sm"
          disabled={!inputValue.trim()}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </div>
      
      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full rounded-md border bg-white shadow-lg">
          <ul className="max-h-60 overflow-auto py-1 text-base">
            {filteredSuggestions.map((tag) => (
              <li 
                key={tag.id} 
                className="cursor-pointer px-3 py-2 hover:bg-gray-100 text-sm"
                onClick={() => handleSuggestionClick(tag.name)}
              >
                {tag.name}
                {tag.description && (
                  <span className="ml-2 text-xs text-gray-500">{tag.description}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

interface TagListProps {
  tags: Tag[];
  onRemove?: (id: string) => void;
  interactive?: boolean;
}

export const TagList: React.FC<TagListProps> = ({ tags, onRemove, interactive = true }) => {
  return (
    <div className="flex flex-wrap">
      {tags.map(tag => (
        <TagItem 
          key={tag.id} 
          tag={tag} 
          onRemove={onRemove} 
          interactive={interactive}
        />
      ))}
    </div>
  );
};

interface TagFilterProps {
  tags: Tag[];
  selectedTags: string[];
  onTagSelect: (tagIds: string[]) => void;
  categories?: string[];
  className?: string;
  showSearch?: boolean;
}

export const TagFilter: React.FC<TagFilterProps> = ({
  tags,
  selectedTags,
  onTagSelect,
  categories = [],
  className,
  showSearch = true
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredTags, setFilteredTags] = useState<Tag[]>(tags);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    let filtered = tags;
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(tag => 
        tag.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (tag.description && tag.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Filter by category
    if (selectedCategory) {
      filtered = filtered.filter(tag => tag.category === selectedCategory);
    }
    
    setFilteredTags(filtered);
  }, [searchTerm, selectedCategory, tags]);

  const handleTagClick = (tag: Tag) => {
    if (selectedTags.includes(tag.id)) {
      onTagSelect(selectedTags.filter(id => id !== tag.id));
    } else {
      onTagSelect([...selectedTags, tag.id]);
    }
  };

  const handleClearAll = () => {
    onTagSelect([]);
    setSearchTerm('');
    setSelectedCategory(null);
  };

  // Group tags by category if categories are provided
  const tagsByCategory = categories.length
    ? categories.reduce<Record<string, Tag[]>>((acc, category) => {
        acc[category] = filteredTags.filter(tag => tag.category === category);
        return acc;
      }, {})
    : { all: filteredTags };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center">
          <h3 className="text-sm font-medium mr-2">Filter by Tags</h3>
          {selectedTags.length > 0 && (
            <Badge variant="outline" className="ml-2">
              {selectedTags.length} selected
            </Badge>
          )}
        </div>
        
        <div className="flex space-x-2">
          {categories.length > 0 && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <Filter className="h-3.5 w-3.5 mr-1" />
                  {selectedCategory || "All Categories"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-48 p-2">
                <div className="space-y-1">
                  <button
                    className={cn(
                      "w-full text-left px-2 py-1 rounded text-sm",
                      !selectedCategory ? "bg-primary text-white" : "hover:bg-gray-100"
                    )}
                    onClick={() => setSelectedCategory(null)}
                  >
                    All Categories
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category}
                      className={cn(
                        "w-full text-left px-2 py-1 rounded text-sm",
                        selectedCategory === category ? "bg-primary text-white" : "hover:bg-gray-100"
                      )}
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          )}
          
          {selectedTags.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleClearAll} className="h-8">
              Clear All
            </Button>
          )}
        </div>
      </div>
      
      {showSearch && (
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            type="search"
            placeholder="Search tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      )}
      
      <div className="space-y-4">
        {categories.length ? (
          Object.entries(tagsByCategory).map(([category, categoryTags]) => (
            categoryTags.length > 0 && (
              <div key={category} className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-gray-500">
                  {category}
                </Label>
                <TagList
                  tags={categoryTags}
                  onRemove={(id) => onTagSelect(selectedTags.filter(tagId => tagId !== id))}
                  interactive={false}
                />
              </div>
            )
          ))
        ) : (
          <TagList
            tags={filteredTags}
            onRemove={(id) => onTagSelect(selectedTags.filter(tagId => tagId !== id))}
            interactive={false}
          />
        )}
      </div>
    </div>
  );
};

interface TagManagerProps {
  tags: Tag[];
  onAddTag: (tagName: string, category?: string) => void;
  onUpdateTag: (tag: Tag) => void;
  onDeleteTag: (id: string) => void;
  categories?: string[];
  className?: string;
}

export const TagManager: React.FC<TagManagerProps> = ({
  tags,
  onAddTag,
  onUpdateTag,
  onDeleteTag,
  categories = [],
  className
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [tagName, setTagName] = useState('');
  const [tagDescription, setTagDescription] = useState('');
  const [tagCategory, setTagCategory] = useState('');
  
  const filteredTags = tags.filter(tag => {
    let matches = true;
    
    if (searchTerm) {
      matches = tag.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (tag.description && tag.description.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    
    if (selectedCategory && matches) {
      matches = tag.category === selectedCategory;
    }
    
    return matches;
  });
  
  const handleEditTag = (tag: Tag) => {
    setEditingTag(tag);
    setTagName(tag.name);
    setTagDescription(tag.description || '');
    setTagCategory(tag.category || '');
  };
  
  const handleSaveTag = () => {
    if (editingTag && tagName.trim()) {
      onUpdateTag({
        ...editingTag,
        name: tagName.trim(),
        description: tagDescription.trim() || undefined,
        category: tagCategory || undefined
      });
      resetForm();
    }
  };
  
  const handleAddNewTag = () => {
    if (tagName.trim()) {
      onAddTag(tagName.trim(), tagCategory || undefined);
      resetForm();
    }
  };
  
  const resetForm = () => {
    setEditingTag(null);
    setTagName('');
    setTagDescription('');
    setTagCategory('');
  };
  
  return (
    <div className={cn("space-y-6", className)}>
      <div className="bg-white p-4 rounded-lg border shadow-sm">
        <h3 className="text-lg font-medium mb-4">
          {editingTag ? 'Edit Tag' : 'Add New Tag'}
        </h3>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tag-name">Tag Name</Label>
            <Input
              id="tag-name"
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="Enter tag name"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="tag-description">Description (optional)</Label>
            <Input
              id="tag-description"
              value={tagDescription}
              onChange={(e) => setTagDescription(e.target.value)}
              placeholder="Enter tag description"
            />
          </div>
          
          {categories.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="tag-category">Category</Label>
              <select
                id="tag-category"
                value={tagCategory}
                onChange={(e) => setTagCategory(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          )}
          
          <div className="flex justify-end space-x-2">
            {editingTag && (
              <Button variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            )}
            <Button 
              onClick={editingTag ? handleSaveTag : handleAddNewTag}
              disabled={!tagName.trim()}
            >
              {editingTag ? 'Save Changes' : 'Add Tag'}
            </Button>
          </div>
        </div>
      </div>
      
      <div className="bg-white p-4 rounded-lg border shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-medium">Manage Tags</h3>
          
          <div className="flex space-x-2">
            {categories.length > 0 && (
              <select
                value={selectedCategory || ''}
                onChange={(e) => setSelectedCategory(e.target.value || null)}
                className="rounded-md border border-input bg-background px-3 py-1 text-sm h-9 ring-offset-background"
              >
                <option value="">All Categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        
        <div className="relative mb-4">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            type="search"
            placeholder="Search tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <div className="space-y-4 max-h-96 overflow-y-auto p-1">
          {filteredTags.length > 0 ? (
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-4 text-sm font-medium text-gray-500">Name</th>
                  {categories.length > 0 && (
                    <th className="text-left py-2 px-4 text-sm font-medium text-gray-500">Category</th>
                  )}
                  <th className="text-left py-2 px-4 text-sm font-medium text-gray-500">Description</th>
                  <th className="text-right py-2 px-4 text-sm font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTags.map((tag) => (
                  <tr key={tag.id} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-4">
                      <div className="flex items-center">
                        <TagItem tag={tag} />
                      </div>
                    </td>
                    {categories.length > 0 && (
                      <td className="py-2 px-4 text-sm">
                        {tag.category || '-'}
                      </td>
                    )}
                    <td className="py-2 px-4 text-sm text-gray-600">
                      {tag.description || '-'}
                    </td>
                    <td className="py-2 px-4 text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditTag(tag)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => onDeleteTag(tag.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No tags found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 