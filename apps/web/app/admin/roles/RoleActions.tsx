'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/useToast';
import { PermissionEnum } from '@/types/permissions';

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  is_system_role: boolean;
}

interface RoleActionsProps {
  role: Role;
  onUpdate: () => void;
}

export function RoleActions({ role, onUpdate }: RoleActionsProps) {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleDuplicateRole = async () => {
    try {
      setIsLoading(true);
      // Call API to duplicate role
      const response = await fetch(`/api/admin/roles/${role.id}/duplicate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to duplicate role');
      }
      
      const data = await response.json();

      addToast({
        title: 'Role Duplicated',
        description: `${role.name} has been duplicated as ${data.name}.`,
        variant: 'success',
        duration: 5000,
      });
      
      onUpdate();
    } catch (error) {
      addToast({
        title: 'Error',
        description: `Failed to duplicate role: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
        duration: 7000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRole = async () => {
    // System roles cannot be deleted
    if (role.is_system_role) {
      addToast({
        title: 'Action Denied',
        description: 'System roles cannot be deleted.',
        variant: 'destructive',
        duration: 5000,
      });
      return;
    }

    // Show confirmation toast with action
    addToast({
      title: 'Confirm Role Deletion',
      description: `Are you sure you want to delete the role "${role.name}"? This will affect all users with this role.`,
      variant: 'destructive',
      duration: Infinity,
      action: (
        <Button 
          variant="destructive" 
          onClick={confirmDelete}
          size="sm"
        >
          Confirm
        </Button>
      ),
    });
  };

  const confirmDelete = async () => {
    try {
      setIsLoading(true);
      // Call API to delete role
      const response = await fetch(`/api/admin/roles/${role.id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete role');
      }

      addToast({
        title: 'Role Deleted',
        description: `${role.name} has been successfully deleted.`,
        variant: 'success',
        duration: 5000,
      });
      
      onUpdate();
    } catch (error) {
      addToast({
        title: 'Error',
        description: `Failed to delete role: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
        duration: 7000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex space-x-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleDuplicateRole}
        disabled={isLoading}
      >
        Duplicate
      </Button>
      <Button
        variant="destructive"
        size="sm"
        onClick={handleDeleteRole}
        disabled={isLoading || role.is_system_role}
        title={role.is_system_role ? "System roles cannot be deleted" : "Delete this role"}
      >
        Delete
      </Button>
    </div>
  );
} 