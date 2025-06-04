import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// PATCH /api/user/payment-methods/[id]/default
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = Number(session.user.id);
    const cardId = params.id;

    const card = await prisma.bankCard.findFirst({
      where: { id: cardId, userId }
    });

    if (!card) {
      return NextResponse.json({ message: 'Card not found' }, { status: 404 });
    }

    if (card.isDefault) {
      return NextResponse.json(card);
    }

    await prisma.$transaction([
      prisma.bankCard.updateMany({
        where: { userId },
        data: { isDefault: false }
      }),
      prisma.bankCard.update({
        where: { id: cardId },
        data: { isDefault: true }
      })
    ]);

    const updated = await prisma.bankCard.findUnique({ where: { id: cardId } });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error setting default payment method:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
