import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  helper?: string;
  rightIcon?: ReactNode;
  leftIcon?: ReactNode;
  containerClassName?: string;
};

const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      label,
      error,
      helper,
      rightIcon,
      leftIcon,
      containerClassName,
      className,
      required,
      disabled,
      id,
      ...props
    },
    ref,
  ) => {
    const inputId =
      id || (props.name ? `input-${String(props.name)}` : undefined);

    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400"
          >
            {label}
            {required && <span className="mr-1 text-red-500">*</span>}
          </label>
        )}

        <div className="relative">
          {rightIcon && (
            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              {rightIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className={cn(
              "h-12 w-full appearance-none rounded-xl border bg-gray-50 px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400",
              "focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10",
              "dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-500",
              error
                ? "border-red-300 focus:border-red-500 focus:ring-red-500/10 dark:border-red-900/70"
                : "border-gray-200 dark:border-[#1e1e1e]/50",
              disabled && "cursor-not-allowed opacity-60",
              rightIcon && "pr-10",
              leftIcon && "pl-10",
              className,
            )}
            {...props}
          />

          {leftIcon && (
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              {leftIcon}
            </div>
          )}
        </div>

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

TextInput.displayName = "TextInput";

export default TextInput;
