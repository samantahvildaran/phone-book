import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

type MoneyInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange"
> & {
  label?: string;
  value?: string | number | null;
  onChange: (value: string) => void;
  error?: string;
  helper?: string;
  containerClassName?: string;
};

function normalizeDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function rawMoneyValue(value?: string | number | null) {
  if (value === null || value === undefined || value === "") return "";

  return normalizeDigits(String(value))
    .replace(/[,\s٬،]/g, "")
    .replace(/[^\d]/g, "")
    .replace(/^0+(?=\d)/, "");
}

function formatMoney(value?: string | number | null) {
  const raw = rawMoneyValue(value);
  if (!raw) return "";

  return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(
  (
    {
      label,
      value,
      onChange,
      error,
      helper,
      containerClassName,
      className,
      required,
      disabled,
      placeholder = "0",
      ...props
    },
    ref,
  ) => {
    const handleChange = (nextValue: string) => {
      onChange(rawMoneyValue(nextValue));
    };

    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
            {label}
            {required && <span className="mr-1 text-red-500">*</span>}
          </label>
        )}

        <div
          className={cn(
            "flex h-12 w-full overflow-hidden rounded-xl border bg-gray-50 transition",
            "focus-within:border-[#3b82f6] focus-within:ring-4 focus-within:ring-[#3b82f6]/10",
            "dark:bg-[#0a0a0a]",
            error
              ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-500/10 dark:border-red-900/70"
              : "border-gray-200 dark:border-[#1e1e1e]/50",
            disabled && "cursor-not-allowed opacity-60",
          )}
        >
          <input
            ref={ref}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={formatMoney(value)}
            onChange={(event) => handleChange(event.target.value)}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            dir="ltr"
            className={cn(
              "min-w-0 flex-1 bg-transparent px-4 text-left text-sm text-gray-900 outline-none placeholder:text-gray-400",
              "dark:text-white dark:placeholder:text-gray-500",
              disabled && "cursor-not-allowed",
              className,
            )}
            {...props}
          />

          <span className="flex shrink-0 items-center border-r border-gray-200 px-3 text-xs font-semibold text-gray-500 dark:border-[#1e1e1e]/50 dark:text-gray-400">
            تومان
          </span>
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

MoneyInput.displayName = "MoneyInput";

export default MoneyInput;
