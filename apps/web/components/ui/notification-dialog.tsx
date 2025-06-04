"use client";

import React, { useEffect, useRef } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, Bell, CheckCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { createFocusTrap } from '../../lib/a11y-utils';

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'info' | 'success' | 'warning' | 'error';
}

interface NotificationDialogProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClose: () => void;
  isOpen: boolean;
}

export function NotificationDialog({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onClose,
  isOpen
}: NotificationDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const focusTrapRef = useRef<ReturnType<typeof createFocusTrap> | null>(null);

  useEffect(() => {
    if (isOpen && dialogRef.current) {
      focusTrapRef.current = createFocusTrap('notification-dialog');
      focusTrapRef.current.activate();
      const first = dialogRef.current.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      first?.focus();
      return () => focusTrapRef.current?.deactivate();
    }
    return () => focusTrapRef.current?.deactivate();
  }, [isOpen]);
  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onClose}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm transition-all duration-100 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:fade-in"
        />
        <DialogPrimitive.Content
          id="notification-dialog"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="notification-dialog-title"
          className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-lg max-h-[90vh] overflow-hidden"
        >
          <div className="flex flex-col h-full max-h-[80vh]">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" />
                <DialogPrimitive.Title id="notification-dialog-title" className="text-lg font-semibold">
                  اعلان‌ها
                </DialogPrimitive.Title>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onMarkAllAsRead}
                  className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
                >
                  <CheckCheck className="h-4 w-4" />
                  <span>همه را خوانده شده علامت بزن</span>
                </button>
                <DialogPrimitive.Close asChild>
                  <button
                    className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
                    onClick={onClose}
                  >
                    <X className="h-4 w-4" />
                    <span className="sr-only">بستن</span>
                  </button>
                </DialogPrimitive.Close>
              </div>
            </div>
            <div className="overflow-y-auto py-4 flex-1">
              {notifications.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  هیچ اعلانی وجود ندارد
                </div>
              ) : (
                <ul className="space-y-2">
                  {notifications.map((notification) => (
                    <li
                      key={notification.id}
                      className={cn(
                        "p-3 rounded-md border border-border",
                        notification.read ? "bg-background" : "bg-primary/5"
                      )}
                      onClick={() => onMarkAsRead(notification.id)}
                    >
                      <div className="flex justify-between">
                        <h3 className={cn(
                          "text-sm font-medium",
                          notification.read ? "text-foreground" : "text-primary"
                        )}>
                          {notification.title}
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          {notification.time}
                        </span>
                      </div>
                      <p className="text-sm mt-1 text-muted-foreground">
                        {notification.message}
                      </p>
                      {!notification.read && (
                        <div className="mt-2 text-right">
                          <button
                            className="text-xs text-primary hover:underline"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMarkAsRead(notification.id);
                            }}
                          >
                            علامت‌گذاری به عنوان خوانده شده
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
} 