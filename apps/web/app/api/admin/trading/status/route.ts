import { NextResponse } from 'next/server';
import { validateAdminAccess } from '@/lib/api/admin-auth';
import { cookies } from 'next/headers';

// In production, this would be stored in a database
// For this demo, we're using an in-memory object
let tradingStatus = {
  is_paused: false,
  paused_at: null as string | null,
  paused_by: null as string | null,
  reason: null as string | null,
  auto_resume_at: null as string | null,
  restriction_level: 'full',
  max_order_amount: null as number | null
};

// GET endpoint - Fetch current trading status
export async function GET() {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;
    
    return NextResponse.json(tradingStatus);
  } catch (error) {
    console.error('Error fetching trading status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trading status' },
      { status: 500 }
    );
  }
}

// POST endpoint - Update trading status
export async function POST(request: Request) {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;
    
    // Get request data
    const data = await request.json();
    
    // Update trading status
    const now = new Date();
    
    // Get admin info from cookies for attribution
    const cookieStore = cookies();
    const adminEmail = cookieStore.get('admin_email')?.value || 'admin';
    
    // If pausing trading
    if (data.is_paused && !tradingStatus.is_paused) {
      tradingStatus = {
        is_paused: true,
        paused_at: now.toISOString(),
        paused_by: adminEmail,
        reason: data.reason || 'No reason provided',
        auto_resume_at: data.auto_resume_at || null,
        restriction_level: data.restriction_level || 'full',
        max_order_amount: data.restriction_level === 'amount_limited' ? data.max_order_amount : null
      };
    }
    // If resuming trading
    else if (!data.is_paused && tradingStatus.is_paused) {
      tradingStatus = {
        is_paused: false,
        paused_at: null,
        paused_by: null,
        reason: null,
        auto_resume_at: null,
        restriction_level: 'full',
        max_order_amount: null
      };
    }
    // Just updating the existing pause settings
    else if (data.is_paused && tradingStatus.is_paused) {
      tradingStatus = {
        ...tradingStatus,
        reason: data.reason || tradingStatus.reason,
        auto_resume_at: data.auto_resume_at || tradingStatus.auto_resume_at,
        restriction_level: data.restriction_level || tradingStatus.restriction_level,
        max_order_amount: data.restriction_level === 'amount_limited' ? 
          data.max_order_amount : 
          null
      };
    }
    
    return NextResponse.json(tradingStatus);
  } catch (error) {
    console.error('Error updating trading status:', error);
    return NextResponse.json(
      { error: 'Failed to update trading status' },
      { status: 500 }
    );
  }
} 