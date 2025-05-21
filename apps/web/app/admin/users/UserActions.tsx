'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/useToast';

interface UserActionsProps {
  userId: string;
  userName: string;
}

export function UserActions({ userId, userName }: UserActionsProps) {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleApproveUser = async () => {
    try {
      setIsLoading(true);
      // Call API to approve user
      await fetch(`/api/admin/users/${userId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      addToast({
        title: 'User Approved',
        description: `${userName} has been successfully approved.`,
        variant: 'success',
        duration: 5000,
      });
    } catch (error) {
      addToast({
        title: 'Error',
        description: `Failed to approve user: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
        duration: 7000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuspendUser = async () => {
    try {
      setIsLoading(true);
      // Call API to suspend user
      await fetch(`/api/admin/users/${userId}/suspend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      addToast({
        title: 'User Suspended',
        description: `${userName} has been suspended.`,
        variant: 'warning',
        duration: 5000,
      });
    } catch (error) {
      addToast({
        title: 'Error',
        description: `Failed to suspend user: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
        duration: 7000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    // Show confirmation toast with action
    addToast({
      title: 'Confirm Deletion',
      description: `Are you sure you want to delete ${userName}? This action cannot be undone.`,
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
      // Call API to delete user
      await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
      });

      addToast({
        title: 'User Deleted',
        description: `${userName} has been successfully deleted.`,
        variant: 'success',
        duration: 5000,
      });
    } catch (error) {
      addToast({
        title: 'Error',
        description: `Failed to delete user: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
        onClick={handleApproveUser}
        disabled={isLoading}
      >
        Approve
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handleSuspendUser}
        disabled={isLoading}
        className="text-amber-600 border-amber-600 hover:bg-amber-50"
      >
        Suspend
      </Button>
      <Button
        variant="destructive"
        size="sm"
        onClick={handleDeleteUser}
        disabled={isLoading}
      >
        Delete
      </Button>
    </div>
  );
} 