"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth0 } from "../../../hooks/useAuth0";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "../../../components/ui/alert";
import { Loader2, CheckCircle, AlertTriangle, ShieldCheck } from "lucide-react";
import { SumSubWebSdk } from "@sumsub/websdk-react";

interface TokenResponse {
  token: string;
  userId: string;
  expiresAt: string;
}

interface KYCStatus {
  status: "NOT_SUBMITTED" | "PENDING" | "IN_REVIEW" | "VERIFIED" | "REJECTED";
  levelName?: string;
  rejectionReason?: string;
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string;
}

const IdentityVerificationPage = () => {
  const { isAuthenticated, getAccessTokenSilently, loginWithRedirect } = useAuth0();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [kycStatus, setKycStatus] = useState<KYCStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const sdkRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      loginWithRedirect({
        appState: { returnTo: window.location.pathname }
      });
      return;
    }

    const fetchKycStatus = async () => {
      try {
        setLoading(true);
        const token = await getAccessTokenSilently();
        
        // Get current KYC status
        const statusResponse = await fetch("/api/v1/kyc/status", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        
        if (!statusResponse.ok) {
          throw new Error("Failed to fetch KYC status");
        }
        
        const statusData: KYCStatus = await statusResponse.json();
        setKycStatus(statusData);
        
        // If not verified, get SDK token
        if (statusData.status !== "VERIFIED") {
          const tokenResponse = await fetch("/api/v1/kyc/token", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              levelName: "basic-kyc",
              ttlInSeconds: 1800 // 30 minutes
            })
          });
          
          if (!tokenResponse.ok) {
            throw new Error("Failed to get access token");
          }
          
          const tokenData: TokenResponse = await tokenResponse.json();
          setAccessToken(tokenData.token);
        }
        
        setIsReady(true);
      } catch (err: any) {
        console.error("Error fetching KYC data:", err);
        setError(err.message || "خطا در دریافت اطلاعات احراز هویت");
      } finally {
        setLoading(false);
      }
    };
    
    fetchKycStatus();
  }, [isAuthenticated, getAccessTokenSilently, loginWithRedirect]);

  const handleSdkMessage = (type: string, payload: any) => {
    console.log("SumSub SDK message:", type, payload);
    
    if (type === "idCheck.applicantStatus") {
      // Refresh KYC status after changes
      refreshKycStatus();
    }
  };

  const refreshKycStatus = async () => {
    try {
      const token = await getAccessTokenSilently();
      
      const statusResponse = await fetch("/api/v1/kyc/status", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (!statusResponse.ok) {
        throw new Error("Failed to refresh KYC status");
      }
      
      const statusData: KYCStatus = await statusResponse.json();
      setKycStatus(statusData);
    } catch (err: any) {
      console.error("Error refreshing KYC status:", err);
    }
  };

  const renderStatusMessage = () => {
    if (!kycStatus) return null;
    
    switch (kycStatus.status) {
      case "NOT_SUBMITTED":
        return (
          <Alert className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>احراز هویت انجام نشده</AlertTitle>
            <AlertDescription>
              لطفا برای استفاده از تمامی امکانات سایت، احراز هویت خود را انجام دهید.
            </AlertDescription>
          </Alert>
        );
      case "PENDING":
      case "IN_REVIEW":
        return (
          <Alert className="mb-6">
            <Loader2 className="h-4 w-4 animate-spin" />
            <AlertTitle>در حال بررسی</AlertTitle>
            <AlertDescription>
              مدارک شما در حال بررسی است. این فرآیند ممکن است تا 24 ساعت طول بکشد.
            </AlertDescription>
          </Alert>
        );
      case "VERIFIED":
        return (
          <Alert className="mb-6 bg-green-50 text-green-800 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <AlertTitle>تایید شده</AlertTitle>
            <AlertDescription>
              احراز هویت شما با موفقیت انجام شده است. اکنون می‌توانید از تمامی امکانات سایت استفاده کنید.
            </AlertDescription>
          </Alert>
        );
      case "REJECTED":
        return (
          <Alert className="mb-6 bg-red-50 text-red-800 border-red-200">
            <AlertTriangle className="h-4 w-4 text-red-500" />
            <AlertTitle>عدم تایید</AlertTitle>
            <AlertDescription>
              متأسفانه احراز هویت شما تایید نشد. دلیل: {kycStatus.rejectionReason || "خطا در تایید مدارک"}
              <br />
              لطفا دوباره تلاش کنید و از صحت مدارک خود اطمینان حاصل نمایید.
            </AlertDescription>
          </Alert>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin mb-4" />
        <p>در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-6">احراز هویت</h1>
      
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>خطا</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {renderStatusMessage()}
      
      <Card>
        <CardHeader>
          <CardTitle>تایید هویت کاربر</CardTitle>
          <CardDescription>
            برای انجام معاملات با حجم بالا و استفاده از تمامی امکانات سایت، لازم است هویت شما تایید شود.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {isReady && kycStatus && kycStatus.status !== "VERIFIED" && accessToken ? (
            <div className="min-h-[500px] border rounded-md">
              <SumSubWebSdk
                accessToken={accessToken}
                expirationHandler={() => {
                  console.log("Token expired");
                  // Handle token expiration - you might want to refresh the token here
                }}
                config={{
                  lang: "fa",
                  email: "", // SumSub will get this from the token
                  phone: "", // SumSub will get this from the token
                  uiConf: {
                    customCssStr: `
                      .main-header, .main-menu {
                        direction: rtl;
                      }
                      body {
                        font-family: var(--font-sans), Tahoma, sans-serif;
                      }
                    `
                  }
                }}
                options={{
                  addViewportTag: false,
                  adaptIframeHeight: true
                }}
                onMessage={handleSdkMessage}
              />
            </div>
          ) : kycStatus?.status === "VERIFIED" ? (
            <div className="flex flex-col items-center justify-center py-8">
              <ShieldCheck className="h-16 w-16 text-green-500 mb-4" />
              <h3 className="text-xl font-semibold mb-2">احراز هویت شما تایید شده است</h3>
              <p className="text-gray-600 text-center">
                شما می‌توانید از تمامی امکانات سایت استفاده کنید. با تشکر از همکاری شما.
              </p>
            </div>
          ) : (
            <div className="flex justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={() => router.push("/security")}>
            بازگشت
          </Button>
          
          {kycStatus?.status === "VERIFIED" && (
            <Button variant="default" onClick={() => router.push("/dashboard")}>
              رفتن به داشبورد
            </Button>
          )}
          
          {(kycStatus?.status === "REJECTED" || kycStatus?.status === "NOT_SUBMITTED") && (
            <Button onClick={refreshKycStatus}>
              بررسی مجدد وضعیت
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
};

export default IdentityVerificationPage; 