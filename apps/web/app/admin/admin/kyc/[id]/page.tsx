import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
// import prisma from '@/lib/prisma'; // Removed prisma import
import { formatDate } from '@/lib/utils';
import { getKycRequestDetails, AdminKycRequestDetails } from '@/lib/api/kyc'; // Import new function and type
import ApproveForm from './approve-form';
import RejectForm from './reject-form';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // For error display
import { XCircle } from 'lucide-react'; // For error display

export const metadata: Metadata = {
  title: 'Review KYC Verification | Admin',
  description: 'Review and approve/reject KYC verification',
};

export default async function KYCReviewPage({
  params
}: {
  params: { id: string }
}) {
  const { id } = params;
  let verification: AdminKycRequestDetails | null = null;
  let fetchError: string | null = null;

  try {
    // Fetch the KYC verification details using the new API client function
    verification = await getKycRequestDetails(id);
  } catch (error: any) {
    console.error("Failed to fetch KYC details:", error);
    if (error.status === 404) {
      notFound();
    }
    fetchError = error.message || "Failed to load KYC details. Please try again later.";
  }

  if (fetchError) {
    return (
      <div className="space-y-6">
         <Link
            href="/admin/admin/kyc" // Adjusted link
            className="text-sm text-indigo-600 hover:text-indigo-500 inline-flex items-center mb-2"
          >
            ← Back to KYC Management
          </Link>
        <Alert variant="destructive" className="m-4">
          <XCircle className="h-4 w-4" />
          <AlertTitle>Error Loading KYC Details</AlertTitle>
          <AlertDescription>{fetchError}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!verification) {
    // This case should ideally be handled by notFound() in the catch block,
    // but as a fallback:
    notFound();
  }

  // Image URLs from the new data structure
  const documentFrontUrl = verification.document_urls.front;
  const documentBackUrl = verification.document_urls.back; // Optional
  const selfieUrl = verification.document_urls.selfie;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Link 
            href="/admin/admin/kyc" // Adjusted link
            className="text-sm text-indigo-600 hover:text-indigo-500 inline-flex items-center mb-2"
          >
            ← Back to KYC Management
          </Link>
          <h1 className="text-2xl font-bold">KYC Verification Review</h1>
        </div>
        <div className="px-3 py-1 rounded-full text-sm font-medium" 
          style={{
            backgroundColor: verification.status === 'PENDING' ? 'rgb(254, 240, 138)' : 
                            verification.status === 'VERIFIED' ? 'rgb(187, 247, 208)' : 
                            'rgb(254, 226, 226)',
            color: verification.status === 'PENDING' ? 'rgb(161, 98, 7)' : 
                  verification.status === 'VERIFIED' ? 'rgb(22, 101, 52)' : 
                  'rgb(153, 27, 27)'
          }}
        >
          {verification.status}
        </div>
      </div>

      {/* User Information */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">User Information</h2>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Name</p>
            <p className="font-medium">{verification.user_name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Email</p>
            <p className="font-medium">{verification.user_email}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">User ID</p>
            <p className="font-medium">{verification.user_info.id}</p>
          </div>
          {verification.user_info.phone && (
            <div>
              <p className="text-sm text-gray-500">Phone</p>
              <p className="font-medium">{verification.user_info.phone}</p>
            </div>
          )}
          {verification.user_info.national_id && (
             <div>
              <p className="text-sm text-gray-500">National ID</p>
              <p className="font-medium">{verification.user_info.national_id}</p>
            </div>
          )}
           {verification.user_info.date_of_birth && (
             <div>
              <p className="text-sm text-gray-500">Date of Birth</p>
              <p className="font-medium">{formatDate(new Date(verification.user_info.date_of_birth))}</p>
            </div>
          )}
          {verification.user_info.address && (
             <div>
              <p className="text-sm text-gray-500">Address</p>
              <p className="font-medium">{verification.user_info.address}</p>
            </div>
          )}
          <div>
            <p className="text-sm text-gray-500">Document Type</p>
            <p className="font-medium">{verification.document_type.replace('_', ' ')}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Submission Date</p>
            <p className="font-medium">{formatDate(new Date(verification.submitted_at))}</p>
          </div>
        </div>
      </div>

      {/* Document Images */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Document Images</h2>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Document Front</p>
            <div className="relative h-64 w-full border rounded overflow-hidden">
              <Image 
                src={documentFrontUrl} 
                alt="Document Front" 
                fill 
                className="object-contain"
                unoptimized // If using external image URLs not configured in next.config.js
              />
            </div>
            <a 
              href={documentFrontUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-sm text-indigo-600 hover:text-indigo-500"
            >
              View Full Size
            </a>
          </div>
          
          {documentBackUrl && (
            <div className="space-y-2">
              <p className="text-sm text-gray-medium">Document Back</p>
              <div className="relative h-64 w-full border rounded overflow-hidden">
                <Image 
                  src={documentBackUrl} 
                  alt="Document Back" 
                  fill 
                  className="object-contain"
                  unoptimized // If using external image URLs
                />
              </div>
              <a 
                href={documentBackUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-indigo-600 hover:text-indigo-500"
              >
                View Full Size
              </a>
            </div>
          )}
          
          <div className="space-y-2">
            <p className="text-sm font-medium">Selfie with Document</p>
            <div className="relative h-64 w-full border rounded overflow-hidden">
              <Image 
                src={selfieUrl} 
                alt="Selfie with Document" 
                fill 
                className="object-contain"
                unoptimized // If using external image URLs
              />
            </div>
            <a 
              href={selfieUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-sm text-indigo-600 hover:text-indigo-500"
            >
              View Full Size
            </a>
          </div>
        </div>
      </div>

      {/* Action Forms */}
      {verification.status === 'PENDING' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ApproveForm verificationId={verification.kyc_id_str} userId={verification.user_info.id} />
          <RejectForm verificationId={verification.kyc_id_str} userId={verification.user_info.id} />
        </div>
      )}

      {/* Rejection Reason */}
      {verification.status === 'REJECTED' && verification.rejection_reason && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="p-4 bg-red-50 border-b border-red-100">
            <h2 className="text-lg font-medium text-red-800">Rejection Reason</h2>
          </div>
          <div className="p-4">
            <p className="text-red-700">{verification.rejection_reason}</p>
          </div>
        </div>
      )}
    </div>
  );
}