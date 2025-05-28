"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { useSupabase } from '@/hooks/useSupabase';
import { Button } from '@/components/ui/button';

// Define content item type
interface ContentItem {
  id: string;
  title: string;
  slug: string;
  type: string;
  status: 'PUBLISHED' | 'DRAFT' | string;
  updatedAt: Date;
  author: {
    id: string;
    name: string;
  };
  tags: Array<{ id: string; name: string }>;
}

export function ContentListClient() {
  const router = useRouter();
  const { isAuthenticated, user, isLoading } = useAuth();
  const { supabase } = useSupabase();
  const [content, setContent] = useState<ContentItem[]>([]);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Check if user is admin
  useEffect(() => {
    async function checkAdminStatus() {
      if (!isAuthenticated || !user) {
        router.push('/auth/login');
        return;
      }
      
      try {
        // Get user's role from RLS policies or user metadata
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();
          
        if (error) {
          console.error('Error fetching role:', error);
          setIsAdmin(false);
          router.push('/');
          return;
        }
        
        const isUserAdmin = data?.role === 'admin';
        setIsAdmin(isUserAdmin);
        
        if (!isUserAdmin) {
          router.push('/');
        }
      } catch (error) {
        console.error('Error checking admin status:', error);
        setIsAdmin(false);
        router.push('/');
      }
    }
    
    if (!isLoading) {
      checkAdminStatus();
    }
  }, [isAuthenticated, user, isLoading, router, supabase]);
  
  // Fetch content data
  useEffect(() => {
    async function fetchContent() {
      if (!isAdmin) return;
      
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('content')
          .select(`
            id, 
            title, 
            slug, 
            type, 
            status, 
            updated_at,
            author:user_id (id, name),
            tags (id, name)
          `)
          .order('updated_at', { ascending: false });
          
        if (error) {
          console.error('Error fetching content:', error);
          return;
        }
        
        // Transform data to match ContentItem interface
        const formattedContent = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          slug: item.slug,
          type: item.type,
          status: item.status,
          updatedAt: new Date(item.updated_at),
          author: item.author,
          tags: item.tags || []
        }));
        
        setContent(formattedContent);
      } catch (error) {
        console.error('Error in fetchContent:', error);
      } finally {
        setLoading(false);
      }
    }
    
    if (isAdmin) {
      fetchContent();
    }
  }, [isAdmin, supabase]);
  
  // Show loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  // Show content only if user is admin
  if (!isAdmin) {
    return null; // Router will redirect, but just in case
  }
  
  const handleCreateNew = () => {
    router.push('/admin/content/create');
  };
  
  const handleEdit = (id: string) => {
    router.push(`/admin/content/edit/${id}`);
  };
  
  const handleView = (slug: string) => {
    window.open(`/content/${slug}`, '_blank');
  };
  
  const handleDelete = (id: string) => {
    router.push(`/admin/content/delete/${id}`);
  };
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Content Management</h1>
        <Button 
          onClick={handleCreateNew}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Create New
        </Button>
      </div>
      
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Updated</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {content.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{item.title}</div>
                    <div className="text-sm text-gray-500">{`/content/${item.slug}`}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {item.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      item.status === 'PUBLISHED' 
                        ? 'bg-green-100 text-green-800' 
                        : item.status === 'DRAFT' 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : 'bg-gray-100 text-gray-800'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.updatedAt.toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <Button 
                        onClick={() => handleEdit(item.id)}
                        variant="ghost"
                        size="sm"
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        Edit
                      </Button>
                      <Button 
                        onClick={() => handleView(item.slug)}
                        variant="ghost"
                        size="sm"
                        className="text-green-600 hover:text-green-900"
                      >
                        View
                      </Button>
                      <Button 
                        onClick={() => handleDelete(item.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              
              {content.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                    No content found. Create your first content item.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
} 