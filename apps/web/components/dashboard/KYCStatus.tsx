'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { FiCheckCircle, FiXCircle, FiAlertTriangle, FiClock, FiArrowRight, FiUser, FiFileText } from 'react-icons/fi';
import { KycService, KycStatus, KycStatusData } from '@/lib/services/kyc';

export default function KYCStatusComponent() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kycData, setKycData] = useState<KycStatusData | null>(null);

  useEffect(() => {
    const fetchKYCStatus = async () => {
      try {
        setLoading(true);
        const status = await KycService.getStatus();
        setKycData(status);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        console.error('Error fetching KYC status:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchKYCStatus();
  }, []);

  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-4 animate-pulse">
        <div className="h-6 w-1/3 bg-gray-200 rounded mb-4"></div>
        <div className="h-24 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white shadow rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Verification Status</h3>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <p>Unable to load your KYC status: {error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="text-red-700 underline mt-1 text-sm"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const getStatusDisplay = () => {
    if (!kycData) return null;

    switch (kycData.status) {
      case 'NOT_SUBMITTED':
        return (
          <div className="bg-blue-50 text-blue-700 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <FiUser className="h-5 w-5 text-blue-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium">Verification Required</h3>
                <div className="mt-2 text-sm">
                  <p>You need to complete identity verification to access all platform features.</p>
                </div>
                <div className="mt-4">
                  <Link 
                    href="/kyc/verification" 
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Start Verification <FiArrowRight className="ml-2" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      
      case 'PENDING':
        return (
          <div className="bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <FiClock className="h-5 w-5 text-yellow-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium">Verification In Progress</h3>
                <div className="mt-2 text-sm">
                  <p>Your documents are being reviewed by our team. This usually takes 1-2 business days.</p>
                  {kycData.updatedAt && (
                    <p className="mt-1">Submitted: {new Date(kycData.updatedAt).toLocaleDateString()}</p>
                  )}
                </div>
                <div className="mt-4">
                  <Link 
                    href="/kyc/verification" 
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                  >
                    View Status <FiArrowRight className="ml-2" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      
      case 'VERIFIED':
        return (
          <div className="bg-green-50 text-green-700 border border-green-200 rounded-lg p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <FiCheckCircle className="h-5 w-5 text-green-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium">Verification Complete</h3>
                <div className="mt-2 text-sm">
                  <p>Your identity has been verified. You have full access to all platform features.</p>
                  {kycData.updatedAt && (
                    <p className="mt-1">Verified on: {new Date(kycData.updatedAt).toLocaleDateString()}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      
      case 'REJECTED':
        return (
          <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <FiXCircle className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium">Verification Rejected</h3>
                <div className="mt-2 text-sm">
                  <p>Unfortunately, your verification was not approved.</p>
                  {kycData.rejectionReason && (
                    <p className="mt-1 font-medium">Reason: {kycData.rejectionReason}</p>
                  )}
                </div>
                <div className="mt-4">
                  <Link 
                    href="/kyc/verification" 
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    Try Again <FiArrowRight className="ml-2" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 sm:px-6">
        <div className="flex items-center">
          <FiFileText className="h-5 w-5 text-gray-400 mr-2" />
          <h3 className="text-lg font-medium text-gray-900">Identity Verification</h3>
        </div>
      </div>
      <div className="px-4 py-5 sm:p-6">
        {getStatusDisplay()}
        
        {/* KYC Progress Steps */}
        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-between">
              <div className="flex flex-col items-center">
                <span className={`h-8 w-8 rounded-full flex items-center justify-center ${
                  kycData ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  1
                </span>
                <span className="text-xs mt-1">Registration</span>
              </div>
              
              <div className="flex flex-col items-center">
                <span className={`h-8 w-8 rounded-full flex items-center justify-center ${
                  kycData && ['PENDING', 'VERIFIED', 'REJECTED'].includes(kycData.status) 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  2
                </span>
                <span className="text-xs mt-1">Document Upload</span>
              </div>
              
              <div className="flex flex-col items-center">
                <span className={`h-8 w-8 rounded-full flex items-center justify-center ${
                  kycData && ['VERIFIED', 'REJECTED'].includes(kycData.status) 
                    ? kycData.status === 'VERIFIED'
                      ? 'bg-green-500 text-white'
                      : 'bg-red-500 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  3
                </span>
                <span className="text-xs mt-1">Verification</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {kycData && kycData.status === 'PENDING' && (
        <div className="px-4 py-4 bg-gray-50 sm:px-6 border-t border-gray-200">
          <div className="flex items-center text-sm text-gray-500">
            <FiAlertTriangle className="mr-2 h-4 w-4 text-yellow-500" />
            <p>You can continue to use basic features while verification is in progress</p>
          </div>
        </div>
      )}
    </div>
  );
} 