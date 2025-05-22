import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = (page - 1) * limit;
    
    // In a real application, this would fetch from the database
    // For now, we'll use mock data
    const allPendingKyc = generateMockKycData(25);
    
    // Apply pagination
    const paginatedKyc = allPendingKyc.slice(offset, offset + limit);
    const total = allPendingKyc.length;
    
    return NextResponse.json({
      success: true,
      data: paginatedKyc,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching pending KYC verifications:', error);
    return NextResponse.json({ error: 'Failed to fetch KYC data' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { kycId, action, notes } = await request.json();
    
    if (!kycId) {
      return NextResponse.json({ error: 'KYC ID is required' }, { status: 400 });
    }
    
    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
    
    // In a real implementation, this would update the database record
    // For now, we'll just return success
    
    return NextResponse.json({
      success: true,
      message: `KYC verification ${kycId} has been ${action}ed`,
      data: {
        id: kycId,
        status: action === 'approve' ? 'verified' : 'rejected',
        updatedAt: new Date().toISOString(),
        notes: notes || null
      }
    });
    
  } catch (error) {
    console.error('Error updating KYC verification:', error);
    return NextResponse.json({ error: 'Failed to update KYC verification' }, { status: 500 });
  }
}

// Helper function to generate mock KYC data
function generateMockKycData(count: number) {
  const idTypes = ['national_id', 'passport', 'driver_license'];
  const kycData = [];
  
  for (let i = 0; i < count; i++) {
    const submittedDate = new Date();
    submittedDate.setDate(submittedDate.getDate() - Math.floor(Math.random() * 10));
    
    kycData.push({
      id: `KYC-${10000 + i}`,
      userId: `USR-${10000 + Math.floor(Math.random() * 1000)}`,
      fullName: `User ${Math.floor(Math.random() * 1000)}`,
      email: `user${Math.floor(Math.random() * 1000)}@example.com`,
      phone: `+98${Math.floor(Math.random() * 1000000000)}`,
      idType: idTypes[Math.floor(Math.random() * idTypes.length)],
      idNumber: `ID-${Math.floor(Math.random() * 1000000)}`,
      idImageUrl: `https://example.com/kyc/id/${10000 + i}.jpg`,
      selfieImageUrl: `https://example.com/kyc/selfie/${10000 + i}.jpg`,
      addressProofUrl: `https://example.com/kyc/address/${10000 + i}.jpg`,
      status: 'pending',
      submittedAt: submittedDate.toISOString(),
      updatedAt: null
    });
  }
  
  // Sort by submission date, most recent first
  return kycData.sort((a, b) => 
    new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
} 