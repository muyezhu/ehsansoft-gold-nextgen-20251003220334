import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0-client';
import { prisma } from '@/lib/db';
import { formatDate } from '@/lib/utils';

/**
 * GET /api/transactions/export
 * Export user transactions to CSV or Excel format
 */
export async function GET(req: NextRequest) {
  try {
    // Authenticate user
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Get query parameters
    const searchParams = req.nextUrl.searchParams;
    const format = searchParams.get('format') || 'csv';
    const fromDate = searchParams.get('from') ? new Date(searchParams.get('from')!) : undefined;
    const toDate = searchParams.get('to') ? new Date(searchParams.get('to')!) : undefined;
    const transactionType = searchParams.get('type') || undefined;
    
    // Validate format
    if (format !== 'csv' && format !== 'excel') {
      return NextResponse.json(
        { error: 'Invalid format. Must be csv or excel.' },
        { status: 400 }
      );
    }
    
    // Build filter
    const filter: any = {
      userId: session.user.sub,
    };
    
    // Add date filters if provided
    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.gte = fromDate;
      if (toDate) filter.createdAt.lte = toDate;
    }
    
    // Add transaction type filter if provided
    if (transactionType) {
      filter.transactionType = transactionType;
    }
    
    // Get transactions from database
    const transactions = await prisma.transaction.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        transactionType: true,
        amount: true,
        currency: true,
        status: true,
        description: true,
        referenceId: true,
        createdAt: true,
        completedAt: true,
      },
    });
    
    // If no transactions found
    if (transactions.length === 0) {
      return NextResponse.json(
        { error: 'No transactions found for the specified criteria' },
        { status: 404 }
      );
    }
    
    // Define CSV headers - use both English and Persian for better compatibility
    const headers = [
      'ID,Transaction Type,Amount,Currency,Status,Description,Reference ID,Created At,Completed At',
      'شناسه,نوع تراکنش,مبلغ,ارز,وضعیت,توضیحات,شناسه مرجع,تاریخ ایجاد,تاریخ تکمیل'
    ].join('\n');
    
    // Generate CSV content
    const rows = transactions.map((tx: {
      id: string;
      transactionType: string;
      amount: number | bigint;
      currency: string;
      status: string;
      description: string | null;
      referenceId: string | null;
      createdAt: Date;
      completedAt: Date | null;
    }) => {
      return [
        tx.id,
        tx.transactionType,
        tx.amount.toString(),
        tx.currency,
        tx.status,
        `"${tx.description || ''}"`, // Wrap in quotes to handle commas
        tx.referenceId || '',
        formatDate(tx.createdAt),
        tx.completedAt ? formatDate(tx.completedAt) : ''
      ].join(',');
    });
    
    // Combine headers and rows
    const csvContent = [headers, ...rows].join('\n');
    
    // Set the appropriate headers for download
    const filename = `transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename=${filename}`
      }
    });
    
  } catch (error) {
    console.error('Error exporting transactions:', error);
    return NextResponse.json(
      { error: 'Failed to export transactions' },
      { status: 500 }
    );
  }
} 