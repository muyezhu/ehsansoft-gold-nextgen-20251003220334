import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';

// Mock database for demo purposes
let mockCards = [
  {
    id: '1',
    user_id: '123456789',
    card_number: '6104-3370-1234-5678',
    bank_name: 'ملت',
    card_holder: 'علی محمدی',
    sheba: 'IR060170000000100123456789',
    is_default: true,
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    user_id: '123456789',
    card_number: '6037-9971-1234-5678',
    bank_name: 'ملی',
    card_holder: 'علی محمدی',
    sheba: 'IR620170000000200123456789',
    is_default: false,
    created_at: new Date().toISOString()
  }
];

// Helper function to authenticate request
async function authenticateRequest(req: NextRequest) {
  const session = await getSession();
  
  if (!session?.user) {
    return null;
  }
  
  // In a real implementation, validate the token from the Authorization header
  // For now, just returning the mock user ID
  return '123456789';
}

// GET /api/user/payment-methods
export async function GET(req: NextRequest) {
  try {
    const userId = await authenticateRequest(req);
    
    if (!userId) {
      return NextResponse.json(
        { message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // In a real implementation, fetch cards from database
    const userCards = mockCards.filter(card => card.user_id === userId);
    
    return NextResponse.json(userCards);
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/user/payment-methods
export async function POST(req: NextRequest) {
  try {
    const userId = await authenticateRequest(req);
    
    if (!userId) {
      return NextResponse.json(
        { message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const body = await req.json();
    
    // Validate required fields
    if (!body.card_number || !body.bank_name || !body.card_holder) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Check if card already exists
    const cardExists = mockCards.some(
      card => card.user_id === userId && card.card_number === body.card_number
    );
    
    if (cardExists) {
      return NextResponse.json(
        { detail: 'این کارت قبلا ثبت شده است' },
        { status: 400 }
      );
    }
    
    // If card is marked as default, update other cards
    if (body.is_default) {
      mockCards = mockCards.map(card => 
        card.user_id === userId 
          ? { ...card, is_default: false } 
          : card
      );
    }
    
    // Create new card
    const newCard = {
      id: Math.random().toString(36).substring(2, 11),
      user_id: userId,
      card_number: body.card_number,
      bank_name: body.bank_name,
      card_holder: body.card_holder,
      sheba: body.sheba || null,
      is_default: body.is_default || false,
      created_at: new Date().toISOString()
    };
    
    // Add to mock database
    mockCards.push(newCard);
    
    return NextResponse.json(newCard, { status: 201 });
  } catch (error) {
    console.error('Error creating payment method:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
} 