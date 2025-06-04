import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// DELETE /api/user/payment-methods/[id]
export async function DELETE(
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

    await prisma.bankCard.delete({ where: { id: cardId } });

    if (card.isDefault) {
      const nextCard = await prisma.bankCard.findFirst({
        where: { userId },
        orderBy: { createdAt: 'asc' }
      });

      if (nextCard) {
        await prisma.bankCard.update({
          where: { id: nextCard.id },
          data: { isDefault: true }
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting payment method:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
