import { AlertCircle } from "lucide-react";
import { cn } from "../../lib/utils";

type FieldErrorProps = {
  message?: string;
  className?: string;
};

export default function FieldError({ message, className }: FieldErrorProps) {
  if (!message) return null;

  return (
    <div
      className={cn(
        "mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400",
        className,
      )}
    >
      <AlertCircle size={14} />
      <span>{message}</span>
    </div>
  );
}
