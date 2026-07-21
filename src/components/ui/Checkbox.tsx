import { forwardRef, type InputHTMLAttributes } from "react";
import { Check } from "lucide-react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: string;
  description?: string;
  error?: string;
  containerClassName?: string;
};

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      label,
      description,
      error,
      containerClassName,
      className,
      disabled,
      checked,
      required,
      id,
      ...props
    },
    ref,
  ) => {
    const checkboxId =
      id || (props.name ? `checkbox-${String(props.name)}` : undefined);

    return (
      <div className={cn("w-full", containerClassName)}>
        <label
          htmlFor={checkboxId}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-xl border bg-gray-50 p-4 transition",
            "dark:bg-[#0a0a0a]",
            error
              ? "border-red-300 dark:border-red-900/70"
              : "border-gray-200 hover:border-[#3b82f6]/60 dark:border-[#1e1e1e]/50",
            disabled && "cursor-not-allowed opacity-60",
            className,
          )}
        >
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            disabled={disabled}
            checked={checked}
            aria-invalid={Boolean(error)}
            className="sr-only"
            {...props}
          />

          <span
            className={cn(
              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
              checked
                ? "border-[#3b82f6] bg-[#3b82f6] text-white"
                : "border-gray-300 bg-white text-transparent dark:border-[#2a2a2a] dark:bg-[#111]",
            )}
          >
            <Check size={14} strokeWidth={3} />
          </span>

          <span className="min-w-0 flex-1">
            {label && (
              <span className="block text-sm font-semibold text-gray-800 dark:text-gray-200">
                {label}
                {required && <span className="mr-1 text-red-500">*</span>}
              </span>
            )}

            {description && (
              <span className="mt-1 block text-xs leading-6 text-gray-500 dark:text-gray-400">
                {description}
              </span>
            )}
          </span>
        </label>

        <FieldError message={error} />
      </div>
    );
  },
);

Checkbox.displayName = "Checkbox";

export default Checkbox;
