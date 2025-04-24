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

// DELETE /api/user/payment-methods/[id]
export async function DELETE(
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
    
    // Store if card was default
    const wasDefault = targetCard.is_default;
    
    // Remove card from mock database
    mockCards = mockCards.filter(card => card.id !== cardId);
    
    // If deleted card was default and other cards exist, set another as default
    if (wasDefault) {
      const userCards = mockCards.filter(card => card.user_id === userId);
      if (userCards.length > 0) {
        const firstCardId = userCards[0].id;
        mockCards = mockCards.map(card => 
          card.id === firstCardId
            ? { ...card, is_default: true }
            : card
        );
      }
    }
    
    return NextResponse.json(
      { success: true },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting payment method:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
} 