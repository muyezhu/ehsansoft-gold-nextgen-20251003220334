import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

// GET /api/user/payment-methods
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = Number(session.user.id);

    const userCards = await prisma.bankCard.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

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
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = Number(session.user.id);
    const body = await req.json();

    if (!body.card_number || !body.bank_name || !body.card_holder) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }

    const existing = await prisma.bankCard.findFirst({
      where: { userId, cardNumber: body.card_number }
    });

    if (existing) {
      return NextResponse.json(
        { detail: 'این کارت قبلا ثبت شده است' },
        { status: 400 }
      );
    }

    if (body.is_default) {
      await prisma.bankCard.updateMany({
        where: { userId },
        data: { isDefault: false }
      });
    }

    const newCard = await prisma.bankCard.create({
      data: {
        userId,
        bankName: body.bank_name,
        cardNumber: body.card_number,
        cardHolder: body.card_holder,
        expiryDate: body.expiry_date ?? null,
        sheba: body.sheba ?? null,
        isDefault: body.is_default ?? false
      }
    });

    return NextResponse.json(newCard, { status: 201 });
  } catch (error) {
    console.error('Error creating payment method:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
