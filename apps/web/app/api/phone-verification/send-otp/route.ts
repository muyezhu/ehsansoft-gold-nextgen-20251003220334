import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { sendVerificationCode } from "@/lib/auth/auth0Passwordless";

const sendOtpSchema = z.object({
  phone_number: z.string().min(10).max(20)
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
    const validationResult = sendOtpSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, message: "Invalid phone number format" },
        { status: 400 }
      );
    }

    const { phone_number } = validationResult.data;
    
    // Use Auth0 passwordless SMS instead of backend API
    const result = await sendVerificationCode(phone_number);

    if (!result.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: result.message || "Failed to send verification code" 
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Verification code sent successfully",
      expires_in: result.expiresIn || 120
    });
  } catch (error) {
    console.error("Error sending OTP:", error);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred" },
      { status: 500 }
    );
  }
} 