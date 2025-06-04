'use client';

import React, { useState, useEffect } from 'react';
import {
  AdminKycDetail,
  AdminKycUpdatePayload,
  KycStatusResponse // Assuming this has the status enum values or string literals
} from '@/hooks/useApiClient'; // Ensure KycStatusResponse is exported or status strings are used
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, FileText, UserCircle, Edit3, Info, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';


interface KycDetailModalProps {
  kycDetail: AdminKycDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (kycId: string, payload: AdminKycUpdatePayload) => Promise<void>;
  isLoadingUpdate: boolean;
}

export default function KycDetailModal({
  kycDetail,
  isOpen,
  onClose,
  onUpdateStatus,
  isLoadingUpdate,
}: KycDetailModalProps) {
  const { toast } = useToast();
  const [newStatus, setNewStatus] = useState<'VERIFIED' | 'REJECTED' | ''>('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  useEffect(() => {
    if (kycDetail) {
      // Reset form when new detail is loaded or modal opens
      // setNewStatus(kycDetail.status === 'PENDING' ? '' : (kycDetail.status as any)); // Pre-fill if already decided? No, admin makes new decision.
      setNewStatus('');
      setRejectionReason(kycDetail.rejection_reason || '');
      setAdminNotes(kycDetail.metadata?.admin_review_notes || '');
    }
  }, [kycDetail, isOpen]);

  const handleSubmitUpdate = async () => {
    if (!kycDetail || !newStatus) {
      toast({ title: "Error", description: "Please select a new status.", variant: "destructive" });
      return;
    }
    if (newStatus === 'REJECTED' && !rejectionReason.trim()) {
      toast({ title: "Error", description: "Rejection reason is required for rejected status.", variant: "destructive" });
      return;
    }

    const payload: AdminKycUpdatePayload = {
      status: newStatus,
      rejection_reason: newStatus === 'REJECTED' ? rejectionReason : undefined,
      admin_notes: adminNotes || undefined,
    };
    await onUpdateStatus(kycDetail.kyc_id, payload);
    // Parent (page.tsx) will handle closing modal and refreshing list on successful update via toast.
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status.toUpperCase()) {
      case 'VERIFIED': return 'default'; // Usually green
      case 'PENDING': return 'secondary'; // Usually yellow/orange
      case 'REJECTED': return 'destructive';
      default: return 'outline';
    }
  };

  if (!isOpen || !kycDetail) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <UserCircle className="h-6 w-6 mr-2 text-primary rtl:ml-2 rtl:mr-0" />
            KYC Request Details: <span className="font-mono text-sm ml-2 rtl:mr-2">{kycDetail.kyc_id.substring(0,15)}...</span>
          </DialogTitle>
          <DialogDescription>
            Review user information and submitted documents. Approve or reject the KYC request.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
          {/* User Information */}
          <div className="space-y-3">
            <h4 className="font-semibold text-primary border-b pb-1">User Information</h4>
            <p><strong>User ID:</strong> {kycDetail.user_id}</p>
            <p><strong>Full Name:</strong> {kycDetail.user_full_name || 'N/A'}</p>
            <p><strong>Email:</strong> {kycDetail.user_email || 'N/A'}</p>
          </div>

          {/* KYC Status Information */}
          <div className="space-y-3">
            <h4 className="font-semibold text-primary border-b pb-1">KYC Status</h4>
            <p><strong>Current Status:</strong> <Badge variant={getStatusVariant(kycDetail.status)}>{kycDetail.status}</Badge></p>
            <p><strong>Level:</strong> {kycDetail.level_name || 'N/A'}</p>
            <p><strong>Submitted At:</strong> {new Date(kycDetail.created_at).toLocaleString('fa-IR-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            <p><strong>Last Updated:</strong> {new Date(kycDetail.updated_at).toLocaleString('fa-IR-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            {kycDetail.status === 'REJECTED' && kycDetail.rejection_reason && (
              <Alert variant="destructive" className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Rejection Reason</AlertTitle>
                <AlertDescription>{kycDetail.rejection_reason}</AlertDescription>
              </Alert>
            )}
          </div>
        </div>

        {/* Document Paths */}
        <div className="space-y-3 py-4 border-t">
          <h4 className="font-semibold text-primary flex items-center"><FileText className="h-5 w-5 mr-2 rtl:ml-2 rtl:mr-0" />Submitted Documents</h4>
          <p className="text-sm">
            <strong>ID Front:</strong>{' '}
            {kycDetail.document_front_path ? (
              <a
                href={kycDetail.document_front_path}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline"
              >
                Download
              </a>
            ) : (
              'Not provided'
            )}
          </p>
          <p className="text-sm">
            <strong>ID Back:</strong>{' '}
            {kycDetail.document_back_path ? (
              <a
                href={kycDetail.document_back_path}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline"
              >
                Download
              </a>
            ) : (
              'Not provided'
            )}
          </p>
          <p className="text-sm">
            <strong>Selfie:</strong>{' '}
            {kycDetail.selfie_path ? (
              <a
                href={kycDetail.selfie_path}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline"
              >
                Download
              </a>
            ) : (
              'Not provided'
            )}
          </p>
        </div>

        {/* Admin Notes from Metadata */}
        {kycDetail.metadata?.admin_review_notes && (
            <div className="space-y-3 py-4 border-t">
                <h4 className="font-semibold text-primary flex items-center"><Edit3 className="h-5 w-5 mr-2 rtl:ml-2 rtl:mr-0"/>Previous Admin Notes</h4>
                <p className="text-sm p-3 bg-muted rounded-md">{kycDetail.metadata.admin_review_notes}</p>
                {kycDetail.metadata.reviewed_by_admin_id && <p className="text-xs text-muted-foreground">Noted by admin ID: {kycDetail.metadata.reviewed_by_admin_id}</p>}
            </div>
        )}

        {/* Admin Action Form (only if status is PENDING) */}
        {kycDetail.status === 'PENDING' && (
          <div className="space-y-4 py-4 border-t">
            <h4 className="font-semibold text-primary">Admin Action</h4>
            <div>
              <Label htmlFor="newStatus">New Status <span className="text-red-500">*</span></Label>
              <Select value={newStatus} onValueChange={(value) => setNewStatus(value as 'VERIFIED' | 'REJECTED')}>
                <SelectTrigger id="newStatus"><SelectValue placeholder="Select new status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VERIFIED">VERIFIED</SelectItem>
                  <SelectItem value="REJECTED">REJECTED</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {newStatus === 'REJECTED' && (
              <div>
                <Label htmlFor="rejectionReason">Rejection Reason <span className="text-red-500">*</span></Label>
                <Textarea
                  id="rejectionReason"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide a clear reason for rejection..."
                  className="min-h-[80px]"
                />
              </div>
            )}

            <div>
              <Label htmlFor="adminNotes">Admin Notes (Optional)</Label>
              <Textarea
                id="adminNotes"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Internal notes about this review..."
                className="min-h-[80px]"
              />
            </div>
          </div>
        )}

        {!kycDetail.status || kycDetail.status !== 'PENDING' && (
             <div className="py-4 border-t">
                <Alert variant="default">
                    <Info className="h-4 w-4" />
                    <AlertTitle>No Action Required</AlertTitle>
                    <AlertDescription>
                        This KYC request is not in PENDING status. No further action can be taken from this modal.
                    </AlertDescription>
                </Alert>
            </div>
        )}


        <DialogFooter className="pt-4 border-t">
          <DialogClose asChild>
            <Button type="button" variant="outline" onClick={onClose}>Close</Button>
          </DialogClose>
          {kycDetail.status === 'PENDING' && (
            <Button type="button" onClick={handleSubmitUpdate} disabled={isLoadingUpdate || !newStatus}>
              {isLoadingUpdate && <Loader2 className="mr-2 h-4 w-4 animate-spin rtl:ml-2 rtl:mr-0" />}
              Submit Update
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
