'use client';

import React from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/button';
import { formatNumber } from '../../lib/utils';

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
  order: Order | null;
  onClose: () => void;
  onApprove?: (order: Order) => void;
  onReject?: (order: Order) => void;
}

export function OrderDetailModal({ 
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-lg md:max-w-lg">
        <div className="flex items-center justify-between pb-4 border-b">
          <h2 className="text-xl font-bold">جزئیات سفارش</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-4 space-y-4">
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

          {isPending && (
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button
                variant="outline"
                className="ml-3"
                onClick={() => onReject?.(order)}
              >
                رد سفارش
              </Button>
              <Button
                variant="default"
                onClick={() => onApprove?.(order)}
              >
                تأیید سفارش
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 