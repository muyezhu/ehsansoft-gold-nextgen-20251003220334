import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { formatDate } from '@/lib/utils';
import ApproveForm from './approve-form';
import RejectForm from './reject-form';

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

  // Fetch the KYC verification with user data
  const verification = await prisma.kYCVerification.findUnique({
    where: {
      id: id,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          created_at: true,
        },
      },
    },
  });

  if (!verification) {
    notFound();
  }

  // Format image URLs 
  const documentFrontUrl = verification.document_front;
  const documentBackUrl = verification.document_back || '';
  const selfieUrl = verification.selfie;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Link 
            href="/admin/kyc" 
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
            <p className="font-medium">{verification.user.name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Email</p>
            <p className="font-medium">{verification.user.email}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Document Type</p>
            <p className="font-medium">{verification.document_type.replace('_', ' ')}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Registered Since</p>
            <p className="font-medium">{formatDate(verification.user.created_at)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Submission Date</p>
            <p className="font-medium">{formatDate(verification.created_at)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Last Updated</p>
            <p className="font-medium">{formatDate(verification.updated_at)}</p>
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
              <p className="text-sm font-medium">Document Back</p>
              <div className="relative h-64 w-full border rounded overflow-hidden">
                <Image 
                  src={documentBackUrl} 
                  alt="Document Back" 
                  fill 
                  className="object-contain"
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
          <ApproveForm verificationId={verification.id} userId={verification.user_id} />
          <RejectForm verificationId={verification.id} userId={verification.user_id} />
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