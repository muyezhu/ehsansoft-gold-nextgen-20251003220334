'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useApiClient, AdminKycRequestListItem, AdminKycDetail, AdminKycUpdatePayload, AdminPendingKycListResponse } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, RefreshCw } from 'lucide-react';
import { Pagination } from '@/packages/ui/src/pagination';
import KycRequestTable from '@/components/admin/kyc/KycRequestTable';
import KycDetailModal from '@/components/admin/kyc/KycDetailModal';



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

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, current_page: page }));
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

      {pagination.total_pages > 1 && (
        <Pagination
          totalItems={pagination.total_count}
          itemsPerPage={pagination.page_size}
          currentPage={pagination.current_page}
          onPageChange={handlePageChange}
          className="mt-6"
        />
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
