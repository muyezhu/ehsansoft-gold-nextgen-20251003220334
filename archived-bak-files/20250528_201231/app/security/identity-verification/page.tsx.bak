"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface KYCStatus {
  status: "NOT_SUBMITTED" | "PENDING" | "IN_REVIEW" | "VERIFIED" | "REJECTED";
  levelName?: string;
  rejectionReason?: string;
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string;
}

export default function IdentityVerificationPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [kycStatus, setKycStatus] = useState<KYCStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState("id-card");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchKycStatus();
  }, []);

  const fetchKycStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get current KYC status
      const response = await fetch("/api/kyc/status");
      
      if (!response.ok) {
        throw new Error("Failed to fetch KYC status");
      }
      
      const data = await response.json();
      setKycStatus(data);
    } catch (err: any) {
      console.error("Error fetching KYC data:", err);
      setError(err.message || "Error fetching verification information");
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setDocumentFile(e.target.files[0]);
    }
  };

  const handleSelfieFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelfieFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!documentFile || !selfieFile) {
      setError("Please upload both document and selfie images");
      return;
    }
    
    try {
      setIsSubmitting(true);
      setError(null);
      
      const formData = new FormData();
      formData.append("documentType", selectedTab.toUpperCase());
      formData.append("documentFront", documentFile);
      formData.append("selfie", selfieFile);
      
      const response = await fetch("/api/kyc/upload", {
        method: "POST",
        body: formData
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to upload documents");
      }
      
      // Refresh status
      await fetchKycStatus();
    } catch (err: any) {
      console.error("Error uploading documents:", err);
      setError(err.message || "Error uploading documents");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStatusMessage = () => {
    if (!kycStatus) return null;
    
    switch (kycStatus.status) {
      case "NOT_SUBMITTED":
        return (
          <Alert className="mb-6">
            <AlertTitle>Identity Verification Required</AlertTitle>
            <AlertDescription>
              Please complete identity verification to access all platform features.
            </AlertDescription>
          </Alert>
        );
      case "PENDING":
      case "IN_REVIEW":
        return (
          <Alert className="mb-6">
            <AlertTitle>Under Review</AlertTitle>
            <AlertDescription>
              Your documents are being reviewed. This process may take up to 24 hours.
            </AlertDescription>
          </Alert>
        );
      case "VERIFIED":
        return (
          <Alert className="mb-6 bg-green-50 text-green-800 border-green-200">
            <AlertTitle>Verified</AlertTitle>
            <AlertDescription>
              Your identity has been successfully verified. You can now access all platform features.
            </AlertDescription>
          </Alert>
        );
      case "REJECTED":
        return (
          <Alert className="mb-6 bg-red-50 text-red-800 border-red-200">
            <AlertTitle>Verification Failed</AlertTitle>
            <AlertDescription>
              Unfortunately, your verification was not approved. Reason: {kycStatus.rejectionReason || "Document verification failed"}
              <br />
              Please try again with valid documents.
            </AlertDescription>
          </Alert>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
        <p>Loading verification status...</p>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-6">Identity Verification</h1>
      
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {renderStatusMessage()}
      
      <Card>
        <CardHeader>
          <CardTitle>User Identity Verification</CardTitle>
          <CardDescription>
            Complete identity verification to access all platform features and high-volume trading.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {kycStatus?.status === "VERIFIED" ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="bg-green-100 text-green-800 p-3 rounded-full mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">Your Identity is Verified</h3>
              <p className="text-gray-600 text-center">
                You have successfully completed identity verification. Thank you for your cooperation.
              </p>
            </div>
          ) : kycStatus?.status === "PENDING" || kycStatus?.status === "IN_REVIEW" ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="bg-yellow-100 text-yellow-800 p-3 rounded-full mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">Verification In Progress</h3>
              <p className="text-gray-600 text-center">
                Your documents are being reviewed. This usually takes 24-48 hours.
                <br />
                We'll notify you once the verification is complete.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <Tabs value={selectedTab} onValueChange={setSelectedTab}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="id-card">ID Card</TabsTrigger>
                  <TabsTrigger value="passport">Passport</TabsTrigger>
                  <TabsTrigger value="driver-license">Driver's License</TabsTrigger>
                </TabsList>
                
                <TabsContent value="id-card" className="space-y-4">
                  <div>
                    <Label htmlFor="id-card-upload">Upload your ID card (front side)</Label>
                    <Input 
                      id="id-card-upload" 
                      type="file" 
                      accept="image/*" 
                      onChange={handleDocumentFileChange}
                      className="mt-1"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Please upload a clear image of your ID card. Make sure all details are visible.
                    </p>
                  </div>
                </TabsContent>
                
                <TabsContent value="passport" className="space-y-4">
                  <div>
                    <Label htmlFor="passport-upload">Upload your passport</Label>
                    <Input 
                      id="passport-upload" 
                      type="file" 
                      accept="image/*" 
                      onChange={handleDocumentFileChange}
                      className="mt-1"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Please upload a clear image of your passport main page. Make sure all details are visible.
                    </p>
                  </div>
                </TabsContent>
                
                <TabsContent value="driver-license" className="space-y-4">
                  <div>
                    <Label htmlFor="driver-license-upload">Upload your driver's license</Label>
                    <Input 
                      id="driver-license-upload" 
                      type="file" 
                      accept="image/*" 
                      onChange={handleDocumentFileChange}
                      className="mt-1"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Please upload a clear image of your driver's license. Make sure all details are visible.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
              
              <div className="pt-4 border-t">
                <Label htmlFor="selfie-upload">Selfie with document</Label>
                <Input 
                  id="selfie-upload" 
                  type="file" 
                  accept="image/*" 
                  onChange={handleSelfieFileChange}
                  className="mt-1"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Please upload a selfie showing your face and holding the document you selected above.
                </p>
              </div>
              
              <div className="pt-4">
                <Button type="submit" className="w-full" disabled={isSubmitting || !documentFile || !selfieFile}>
                  {isSubmitting ? (
                    <>
                      <span className="animate-spin mr-2">⟳</span>
                      Submitting...
                    </>
                  ) : (
                    "Submit Documents"
                  )}
                </Button>
              </div>
            </form>
          )}
        </CardContent>

        <CardFooter>
          <div className="text-sm text-gray-500">
            Your personal information is securely processed in accordance with our privacy policy.
          </div>
        </CardFooter>
      </Card>
    </div>
  );
} 