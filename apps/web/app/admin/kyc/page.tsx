'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useApiClient, AdminKycRequestListItem, AdminKycDetail, AdminKycUpdatePayload, AdminPendingKycListResponse } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, RefreshCw } from 'lucide-react';
// Import KycRequestTable and KycDetailModal (to be created)
// For now, we'll define simplified versions or placeholders inline if complex.

// Placeholder for KycRequestTable - will be created in Part 3
const KycRequestTable: React.FC<{
  requests: AdminKycRequestListItem[];
  isLoading: boolean;
  onViewDetails: (kycId: string) => void;
  // TODO: Add pagination controls if needed by table directly
}> = ({ requests, isLoading, onViewDetails }) => {
  if (isLoading && requests.length === 0) {
    return <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (requests.length === 0) {
    return <div className="text-center py-10 text-muted-foreground">No pending KYC requests found.</div>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">KYC ID</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Full Name</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Submitted At</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {requests.map((req) => (
            <tr key={req.kyc_id}>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{req.kyc_id}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{req.user_id}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{req.full_name || 'N/A'}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{req.email || 'N/A'}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(req.submitted_at).toLocaleDateString('fa-IR')}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <Button variant="link" onClick={() => onViewDetails(req.kyc_id)}>View Details</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Placeholder for KycDetailModal - will be created in Part 4
const KycDetailModal: React.FC<{
  kycDetail: AdminKycDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (kycId: string, payload: AdminKycUpdatePayload) => Promise<void>;
  isLoadingUpdate: boolean;
}> = ({ kycDetail, isOpen, onClose, onUpdateStatus, isLoadingUpdate }) => {
  if (!isOpen || !kycDetail) return null;
  // Basic modal structure for now, will be replaced by actual component
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white p-6 rounded-lg shadow-xl max-w-2xl w-full">
        <h2 className="text-xl font-semibold mb-4">KYC Request Details (ID: {kycDetail.kyc_id})</h2>
        <p>Status: {kycDetail.status}</p>
        <p>User: {kycDetail.user_full_name} ({kycDetail.user_email})</p>
        <p>Submitted: {new Date(kycDetail.created_at).toLocaleString('fa-IR')}</p>
        <p>Updated: {new Date(kycDetail.updated_at).toLocaleString('fa-IR')}</p>
        {/* Add form for update here later */}
        <div className="mt-4 flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
};


export default function AdminKycPage() {
  const {
    getAdminPendingKycRequests,
    getAdminKycRequestDetails,
    updateAdminKycStatus,
    isAuthenticated, // To ensure admin is authenticated
    isLoadingSession
  } = useApiClient();
  const { toast } = useToast();

  const [pendingRequests, setPendingRequests] = useState<AdminKycRequestListItem[]>([]);
  const [pagination, setPagination] = useState({
    total_count: 0,
    current_page: 1,
    page_size: 10, // Default page size
    total_pages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedKycRequest, setSelectedKycRequest] = useState<AdminKycDetail | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const fetchPendingRequests = useCallback(async (page = 1, pageSize = 10) => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAdminPendingKycRequests(page, pageSize);
      if (data) {
        setPendingRequests(data.pending_requests);
        setPagination({
          total_count: data.total_count,
          current_page: data.current_page,
          page_size: data.page_size,
          total_pages: data.total_pages,
        });
      } else {
        setPendingRequests([]);
        toast({ title: "Error", description: "Failed to fetch pending KYC requests.", variant: "destructive" });
      }
    } catch (err: any) {
      setError(err.message || "An error occurred while fetching requests.");
      toast({ title: "Error", description: err.message || "Could not load data.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [getAdminPendingKycRequests, isAuthenticated, toast]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPendingRequests(pagination.current_page, pagination.page_size);
    } else if (!isLoadingSession) {
        setIsLoading(false); // Stop loading if not authenticated
        setPendingRequests([]);
    }
  }, [isAuthenticated, isLoadingSession, fetchPendingRequests, pagination.current_page, pagination.page_size]);

  const handleViewDetails = async (kycId: string) => {
    if (!getAdminKycRequestDetails) return;
    try {
      const details = await getAdminKycRequestDetails(kycId);
      if (details) {
        setSelectedKycRequest(details);
        setIsDetailModalOpen(true);
      } else {
        toast({ title: "Error", description: "Could not fetch KYC details.", variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to get details.", variant: "destructive" });
    }
  };

  const handleUpdateKycStatus = async (kycId: string, payload: AdminKycUpdatePayload) => {
    if (!updateAdminKycStatus) return;
    setIsUpdatingStatus(true);
    try {
      const updatedKycRecord = await updateAdminKycStatus(kycId, payload);
      if (updatedKycRecord) {
        toast({ title: "Success", description: `KYC status updated to ${updatedKycRecord.status}.` });
        setIsDetailModalOpen(false);
        setSelectedKycRequest(null);
        fetchPendingRequests(pagination.current_page, pagination.page_size); // Refresh list
      } else {
         // Error toast would have been shown by updateAdminKycStatus itself if it throws
         // but if it returns null without throwing:
        toast({ title: "Error", description: "Failed to update KYC status.", variant: "destructive" });
      }
    } catch (err: any) {
        // Error already handled by updateAdminKycStatus throwing, or display its message
        toast({ title: "Update Error", description: err.message || "An unexpected error occurred.", variant: "destructive" });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoadingSession && !isAuthenticated) {
      return <div className="flex justify-center items-center h-screen"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
  }
  if (!isAuthenticated) {
      return <div className="text-center py-10">Please log in as an admin to view this page.</div>;
  }


  return (
    <div className="container mx-auto py-8 px-4 md:px-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">KYC Management - Pending Requests</h1>
        <Button onClick={() => fetchPendingRequests(pagination.current_page, pagination.page_size)} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="mr-2">Refresh</span>
        </Button>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-4 rounded-md mb-4">{error}</div>}

      <KycRequestTable
        requests={pendingRequests}
        isLoading={isLoading}
        onViewDetails={handleViewDetails}
      />

      {/* TODO: Add Pagination Controls here based on pagination state */}
      {pagination.total_pages > 1 && (
        <div className="flex justify-center items-center space-x-2 rtl:space-x-reverse mt-6">
            <Button
                onClick={() => fetchPendingRequests(pagination.current_page - 1, pagination.page_size)}
                disabled={pagination.current_page <= 1 || isLoading}
                variant="outline"
            >
                Previous
            </Button>
            <span>Page {pagination.current_page} of {pagination.total_pages}</span>
            <Button
                onClick={() => fetchPendingRequests(pagination.current_page + 1, pagination.page_size)}
                disabled={pagination.current_page >= pagination.total_pages || isLoading}
                variant="outline"
            >
                Next
            </Button>
        </div>
      )}

      <KycDetailModal
        kycDetail={selectedKycRequest}
        isOpen={isDetailModalOpen}
        onClose={() => { setIsDetailModalOpen(false); setSelectedKycRequest(null); }}
        onUpdateStatus={handleUpdateKycStatus}
        isLoadingUpdate={isUpdatingStatus}
      />
    </div>
  );
}
