import React from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  CheckCircle, 
  XCircle,
  Filter,
  RefreshCw,
  Search,
  UserCheck,
  Check,
  X,
  FileText,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Metadata } from 'next';
import Link from 'next/link';
// import prisma from '@/lib/prisma'; // Removed prisma import
import { formatDate } from "@/lib/utils";
import { getPendingKycRequests, AdminKycRequestListItem } from '@/lib/api/kyc'; // Import new function and type

// Define the KYC Verification type - This might be removed or adjusted if AdminKycRequestListItem covers all needs
// interface KycVerification {
//   id: string;
//   user: {
//     id: string;
//     name: string;
//     email: string;
//   };
//   document_type: string;
//   status: 'PENDING' | 'VERIFIED' | 'REJECTED';
//   created_at: Date;
//   updated_at: Date;
// }

export const metadata: Metadata = {
  title: 'KYC Verification Management | Admin',
  description: 'Review and manage KYC verification submissions',
};

export default async function KYCManagementPage() {
  let pendingVerifications: AdminKycRequestListItem[] = [];
  let fetchError: string | null = null;

  try {
    // Fetch pending KYC requests using the new API client function
    pendingVerifications = await getPendingKycRequests();
  } catch (error) {
    console.error("Failed to fetch KYC requests:", error);
    fetchError = "Failed to load KYC requests. Please try again later.";
  }

  // Since getPendingKycRequests only fetches pending items,
  // rejected and verified counts will be 0 for now.
  const rejectedVerificationsCount = 0;
  const verifiedVerificationsCount = 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">KYC Verification Management</h1>
        <div className="flex space-x-3">
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
            {pendingVerifications.length} Pending
          </span>
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
            {verifiedVerificationsCount} Verified
          </span>
          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
            {rejectedVerificationsCount} Rejected
          </span>
        </div>
      </div>

      {/* Pending Verifications */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Pending Verifications</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {fetchError && (
            <Alert variant="destructive" className="m-4">
              <XCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{fetchError}</AlertDescription>
            </Alert>
          )}
          {!fetchError && pendingVerifications.length === 0 ? (
            <p className="p-4 text-gray-500 text-center">No pending verifications</p>
          ) : (
            pendingVerifications.map((item) => (
              <div key={item.kyc_id_str} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-medium">{item.user_name}</h3>
                    <p className="text-sm text-gray-500">{item.user_email}</p>
                    <div className="mt-2 flex items-center space-x-4 text-sm">
                      <span>Document Type: <span className="font-medium">{item.document_type.replace('_', ' ')}</span></span>
                      <span>Submitted: <span className="font-medium">{formatDate(new Date(item.submitted_at))}</span></span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Link 
                      href={`/admin/admin/kyc/${item.kyc_id_str}`}
                      className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 text-sm"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recently Verified */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Recently Verified</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {/* Since getPendingKycRequests only fetches pending, these sections will be empty or show "No submissions" */}
          {verifiedVerificationsCount === 0 ? (
            <p className="p-4 text-gray-500 text-center">No verified submissions</p>
          ) : (
            <p className="p-4 text-gray-500 text-center">Displaying verified submissions is not yet implemented with the new API.</p>
            // Placeholder for mapping verified items if/when available
            // verifiedVerifications.slice(0, 5).map((verification) => (
            //   <div key={verification.id} className="p-4 hover:bg-gray-50">
            //     ...
            //   </div>
            // ))
          )}
        </div>
      </div>

      {/* Recently Rejected */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Recently Rejected</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {/* Since getPendingKycRequests only fetches pending, these sections will be empty or show "No submissions" */}
          {rejectedVerificationsCount === 0 ? (
            <p className="p-4 text-gray-500 text-center">No rejected submissions</p>
          ) : (
            <p className="p-4 text-gray-500 text-center">Displaying rejected submissions is not yet implemented with the new API.</p>
            // Placeholder for mapping rejected items if/when available
            // rejectedVerifications.slice(0, 5).map((verification) => (
            //   <div key={verification.id} className="p-4 hover:bg-gray-50">
            //     ...
            //   </div>
            // ))
          )}
        </div>
      </div>
    </div>
  );
}