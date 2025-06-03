'use client';

import React from 'react';
import { Button } from '../ui/button';
import { formatNumber } from '../../lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose, // Added for convenience in footer
} from '@/components/ui/dialog';

interface Order {
  id: string;
  userId: string;
  userName: string;
  orderType: 'buy' | 'sell';
  goldType: string;
  amount: number;
  weight: number;
  price: number;
  status: 'pending' | 'completed' | 'rejected' | 'canceled';
  createdAt: string;
}

interface OrderDetailModalProps {
  isOpen: boolean; // Added isOpen prop
  order: Order | null;
  onClose: () => void;
  onApprove?: (order: Order) => void;
  onReject?: (order: Order) => void;
}

export function OrderDetailModal({
  isOpen, // Added isOpen prop
  order,
  onClose,
  onApprove,
  onReject
}: OrderDetailModalProps) {
  if (!order) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const isPending = order.status === 'pending';

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md md:max-w-lg">
        <DialogHeader>
          <DialogTitle>جزئیات سفارش</DialogTitle>
          {/* The X close button is part of DialogContent by default */}
        </DialogHeader>

        {/* DialogContent typically has p-6. DialogHeader and DialogFooter also manage their spacing. */}
        <div className="space-y-4"> {/* Removed py-4, relying on DialogContent padding and header/footer margins */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">شناسه سفارش</p>
              <p className="font-medium">{order.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">تاریخ</p>
              <p className="font-medium">{formatDate(order.createdAt)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">کاربر</p>
              <p className="font-medium">{order.userName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">شناسه کاربر</p>
              <p className="font-medium">{order.userId}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">نوع سفارش</p>
              <p className="font-medium">{order.orderType === 'buy' ? 'خرید' : 'فروش'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">نوع طلا</p>
              <p className="font-medium">{order.goldType}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">وزن (گرم)</p>
              <p className="font-medium">{formatNumber(order.weight)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">قیمت (تومان / گرم)</p>
              <p className="font-medium">{formatNumber(order.price)}</p>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-500">مبلغ کل (تومان)</p>
            <p className="text-xl font-bold text-blue-600">{formatNumber(order.amount)}</p>
          </div>

          <div>
            <p className="text-sm text-gray-500">وضعیت</p>
            <div className="mt-1">
              {order.status === 'pending' && (
                <span className="inline-flex items-center rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
                  در انتظار تأیید
                </span>
              )}
              {order.status === 'completed' && (
                <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                  تکمیل شده
                </span>
              )}
              {order.status === 'rejected' && (
                <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                  رد شده
                </span>
              )}
              {order.status === 'canceled' && (
                <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
                  لغو شده
                </span>
              )}
            </div>
          </div>
        </div>

        {isPending && onApprove && onReject && ( // Ensure onApprove and onReject are defined before rendering footer
          <DialogFooter> {/* Removed className, rely on default Shadcn DialogFooter styling */}
             {/* DialogClose will automatically call onClose via onOpenChange */}
            <DialogClose asChild>
              <Button
                variant="outline"
                // className="ml-3" // Removed, DialogFooter should handle spacing
                onClick={() => {
                  onReject(order);
                  // onClose(); // DialogClose handles this
                }}
              >
                رد سفارش
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button
                variant="default"
                onClick={() => {
                  onApprove(order);
                  // onClose(); // DialogClose handles this
                }}
              >
                تأیید سفارش
              </Button>
            </DialogClose>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
} 