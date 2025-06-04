'use client';
import { useEffect, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button'; // For consistent styling
import { createFocusTrap } from '@/lib/a11y-utils';

interface SessionWarningModalProps {
  isOpen: boolean;
  onExtend: () => void;
  onLogout: () => void;
  warningDurationSeconds: number;
}

export default function SessionWarningModal({
  isOpen,
  onExtend,
  onLogout,
  warningDurationSeconds
}: SessionWarningModalProps) {
  const [timeLeft, setTimeLeft] = useState(warningDurationSeconds);
  const [currentDir, setCurrentDir] = useState<'rtl' | 'ltr'>('ltr');
  const [currentLang, setCurrentLang] = useState<string>('en');
  const dialogRef = useRef<HTMLDivElement>(null);
  const focusTrapRef = useRef<ReturnType<typeof createFocusTrap> | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentDir(document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
      setCurrentLang(document.documentElement.lang || 'en');
    }
  }, [isOpen]); // Re-check on open in case layout changes lang/dir

  useEffect(() => {
    if (!isOpen) {
      setTimeLeft(warningDurationSeconds);
      return;
    }

    if (timeLeft <= 0) {
      onLogout();
      return;
    }

    const intervalId = setInterval(() => {
      setTimeLeft((prevTime) => prevTime - 1);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isOpen, timeLeft, onLogout, warningDurationSeconds]);

  // Focus management when modal opens
  useEffect(() => {
    if (isOpen && dialogRef.current) {
      focusTrapRef.current = createFocusTrap('session-warning-dialog');
      focusTrapRef.current.activate();
      const firstButton = dialogRef.current.querySelector('button');
      (firstButton as HTMLElement | null)?.focus();
      return () => focusTrapRef.current?.deactivate();
    }
    return () => {
      focusTrapRef.current?.deactivate();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const title = currentLang === 'fa' ? 'هشدار پایان جلسه' : 'Session Timeout Warning';
  const description = currentLang === 'fa'
    ? `جلسه شما به دلیل عدم فعالیت در ${timeLeft} ثانیه دیگر به پایان می‌رسد. آیا مایل به تمدید جلسه هستید؟`
    : `Your session is about to expire in ${timeLeft} seconds due to inactivity. Do you want to stay logged in?`;
  const logoutButtonText = currentLang === 'fa' ? 'خروج' : 'Logout';
  const extendButtonText = currentLang === 'fa' ? 'بله، تمدید کن' : 'Stay Logged In';

  return (
    // The onOpenChange for AlertDialog by default calls setOpen(false) when clicking outside or Esc.
    // If user closes dialog this way, it should ideally be treated as an implicit logout or extend based on policy.
    // For this implementation, onOpenChange is set to call onLogout if the dialog is closed by means other than the buttons.
    // However, AlertDialog typically doesn't allow closing via Esc/outside click if controlled and no AlertDialogCancel is used.
    // We are using Buttons, so this onOpenChange might not be strictly necessary if modal is always closed via button actions.
    <AlertDialog open={isOpen} onOpenChange={(openState) => { if(!openState) onLogout(); }}>
      <AlertDialogContent
        dir={currentDir}
        id="session-warning-dialog"
        ref={dialogRef}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* AlertDialogCancel is not used to prevent accidental close; explicit actions are better. */}
          <Button variant="outline" onClick={onLogout}>{logoutButtonText}</Button>
          <Button onClick={onExtend}>{extendButtonText}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
