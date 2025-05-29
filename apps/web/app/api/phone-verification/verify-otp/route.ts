import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { verifyCode } from "@/lib/auth/auth0Passwordless";

const verifyOtpSchema = z.object({
  phone_number: z.string().min(10).max(20),
  code: z.string().length(6).regex(/^\d+$/)
});

export async function POST(request: NextRequest) {
  try {
    // Get session
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const validationResult = verifyOtpSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, message: "Invalid verification data" },
        { status: 400 }
      );
    }

    const { phone_number, code } = validationResult.data;

    // Use Auth0 passwordless SMS verification instead of backend API
    const result = await verifyCode(phone_number, code);

    if (!result.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: result.message || "Invalid verification code" 
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Phone number verified successfully",
      verified_at: result.verifiedAt || new Date().toISOString()
    });
  } catch (error) {
    console.error("Error verifying OTP:", error);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred" },
      { status: 500 }
    );
  }
} 