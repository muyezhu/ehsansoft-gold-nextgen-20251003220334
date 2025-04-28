import { Button } from "./button";
import { Loader2 } from "lucide-react";
import { ButtonProps } from "./button";

interface LoadingButtonProps extends ButtonProps {
  isLoading?: boolean;
}

export function LoadingButton({
  children,
  isLoading,
  disabled,
  ...props
}: LoadingButtonProps) {
  return (
    <Button {...props} disabled={isLoading || disabled}>
      {isLoading ? (
        <>
          <Loader2 className="ml-2 h-4 w-4 animate-spin" />
          در حال پردازش...
        </>
      ) : (
        children
      )}
    </Button>
  );
} 