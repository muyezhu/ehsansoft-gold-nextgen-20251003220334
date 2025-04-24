import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';

// This is a simplified approach - in a real app, you would import the mock data
// from a shared source or use a real database
// For simplicity, declaring the mock data structure
interface Card {
  id: string;
  user_id: string;
  card_number: string;
  bank_name: string;
  card_holder: string;
  sheba: string | null;
  is_default: boolean;
  created_at: string;
}

// Mock database would be imported in a real implementation
let mockCards: Card[] = [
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

// PATCH /api/user/payment-methods/[id]/default
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await authenticateRequest(req);
    
    if (!userId) {
      return NextResponse.json(
        { message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const cardId = params.id;
    
    // Check if card exists and belongs to user
    const targetCard = mockCards.find(
      card => card.id === cardId && card.user_id === userId
    );
    
    if (!targetCard) {
      return NextResponse.json(
        { message: 'Card not found' },
        { status: 404 }
      );
    }
    
    // If card is already default, do nothing
    if (targetCard.is_default) {
      return NextResponse.json(targetCard);
    }
    
    // Set all user's cards to non-default
    mockCards = mockCards.map(card => 
      card.user_id === userId 
        ? { ...card, is_default: false } 
        : card
    );
    
    // Set target card as default
    mockCards = mockCards.map(card => 
      card.id === cardId 
        ? { ...card, is_default: true } 
        : card
    );
    
    // Get updated card
    const updatedCard = mockCards.find(card => card.id === cardId);
    
    return NextResponse.json(updatedCard);
  } catch (error) {
    console.error('Error setting default payment method:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
} 