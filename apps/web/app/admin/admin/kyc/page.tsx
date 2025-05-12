"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { useAuth0 } from "../../../hooks/useAuth0";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "../../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "../../../components/ui/alert";
import { Textarea } from "../../../components/ui/textarea";
import { Badge } from "../../../components/ui/badge";
import Image from "next/image";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@repo/ui/pagination";
import { toast } from "@repo/ui/toast";
import { formatDate } from "@/lib/utils";
import { format } from 'date-fns-jalali';
import { Metadata } from 'next';
import Link from 'next/link';
import prisma from '@/lib/prisma';

import { getKycVerifications, approveKyc, rejectKyc } from '@/lib/api/kyc';
import { Spinner } from '@repo/ui/spinner';
import { KycVerification } from "@/lib/api/kyc";

interface SelectedVerification {
  verification: KycVerification;
  index: number;
}

export const metadata: Metadata = {
  title: 'KYC Verification Management | Admin',
  description: 'Review and manage KYC verification submissions',
};

export default async function KYCManagementPage() {
  // Fetch KYC verifications with associated user data
  const verifications = await prisma.kYCVerification.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      created_at: 'desc',
    },
  });

  // Group verifications by status
  const pendingVerifications = verifications.filter(v => v.status === 'PENDING');
  const rejectedVerifications = verifications.filter(v => v.status === 'REJECTED');
  const verifiedVerifications = verifications.filter(v => v.status === 'VERIFIED');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">KYC Verification Management</h1>
        <div className="flex space-x-3">
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
            {pendingVerifications.length} Pending
          </span>
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
            {verifiedVerifications.length} Verified
          </span>
          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
            {rejectedVerifications.length} Rejected
          </span>
        </div>
      </div>

      {/* Pending Verifications */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Pending Verifications</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {pendingVerifications.length === 0 ? (
            <p className="p-4 text-gray-500 text-center">No pending verifications</p>
          ) : (
            pendingVerifications.map((verification) => (
              <div key={verification.id} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-medium">{verification.user.name}</h3>
                    <p className="text-sm text-gray-500">{verification.user.email}</p>
                    <div className="mt-2 flex items-center space-x-4 text-sm">
                      <span>Document Type: <span className="font-medium">{verification.document_type.replace('_', ' ')}</span></span>
                      <span>Submitted: <span className="font-medium">{formatDate(verification.created_at)}</span></span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Link 
                      href={`/admin/kyc/${verification.id}`}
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
          {verifiedVerifications.length === 0 ? (
            <p className="p-4 text-gray-500 text-center">No verified submissions</p>
          ) : (
            verifiedVerifications.slice(0, 5).map((verification) => (
              <div key={verification.id} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-medium">{verification.user.name}</h3>
                    <p className="text-sm text-gray-500">{verification.user.email}</p>
                    <div className="mt-2 flex items-center space-x-4 text-sm">
                      <span>Document Type: <span className="font-medium">{verification.document_type.replace('_', ' ')}</span></span>
                      <span>Verified: <span className="font-medium">{formatDate(verification.updated_at)}</span></span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Link 
                      href={`/admin/kyc/${verification.id}`}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recently Rejected */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Recently Rejected</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {rejectedVerifications.length === 0 ? (
            <p className="p-4 text-gray-500 text-center">No rejected submissions</p>
          ) : (
            rejectedVerifications.slice(0, 5).map((verification) => (
              <div key={verification.id} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-medium">{verification.user.name}</h3>
                    <p className="text-sm text-gray-500">{verification.user.email}</p>
                    <div className="mt-2 flex items-center space-x-4 text-sm">
                      <span>Document Type: <span className="font-medium">{verification.document_type.replace('_', ' ')}</span></span>
                      <span>Rejected: <span className="font-medium">{formatDate(verification.updated_at)}</span></span>
                    </div>
                    {verification.rejection_reason && (
                      <p className="mt-2 text-sm text-red-600">
                        Reason: {verification.rejection_reason}
                      </p>
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <Link 
                      href={`/admin/kyc/${verification.id}`}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
} 