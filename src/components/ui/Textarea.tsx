import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  helper?: string;
  containerClassName?: string;
};

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      helper,
      containerClassName,
      className,
      required,
      disabled,
      rows = 5,
      ...props
    },
    ref,
  ) => {
    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
            {label}
            {required && <span className="mr-1 text-red-500">*</span>}
          </label>
        )}

        <textarea
          ref={ref}
          rows={rows}
          disabled={disabled}
          required={required}
          className={cn(
            "w-full resize-none appearance-none rounded-xl border bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400",
            "focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10",
            "dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-500",
            error
              ? "border-red-300 focus:border-red-500 focus:ring-red-500/10 dark:border-red-900/70"
              : "border-gray-200 dark:border-[#1e1e1e]/50",
            disabled && "cursor-not-allowed opacity-60",
            className,
          )}
          {...props}
        />

        {helper && !error && (
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {helper}
          </div>
        )}

        <FieldError message={error} />
      </div>
    );
  },
);

Textarea.displayName = "Textarea";

export default Textarea;
