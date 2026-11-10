import { type ReactNode } from "react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

export type RadioOption = {
  value: string;
  label: string;
  icon?: ReactNode;
};

export const customerGenderOptions: RadioOption[] = [
  { value: "female", label: "خانم" },
  { value: "male", label: "آقا" },
];

type RadioGroupProps = {
  label: string;
  value: string;
  options: RadioOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  helper?: string;
  error?: string;
  className?: string;
};

export default function RadioGroup({
  label,
  value,
  options,
  onChange,
  disabled,
  required,
  helper,
  error,
  className,
}: RadioGroupProps) {
  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
        {label}
        {required && <span className="mr-1 text-red-500">*</span>}
      </legend>

      <div
        role="radiogroup"
        aria-label={label}
        className="grid min-w-0 grid-cols-2 gap-3"
      >
        {options.map((option, index) => {
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "group flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 transition",
                "focus-within:ring-4 focus-within:ring-blue-500/10",
                selected
                  ? "border-blue-500 bg-blue-50 text-blue-700 shadow-sm dark:border-blue-400 dark:bg-blue-500/10 dark:text-blue-300"
                  : "border-gray-200 bg-gray-50 text-gray-700 hover:border-blue-300 hover:bg-blue-50/60 dark:border-[#1e1e1e]/70 dark:bg-[#0a0a0a] dark:text-gray-300 dark:hover:border-blue-800 dark:hover:bg-blue-500/5",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                type="radio"
                name={label}
                value={option.value}
                checked={selected}
                required={required && index === 0}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition",
                  selected
                    ? "border-blue-600 dark:border-blue-300"
                    : "border-gray-300 group-hover:border-blue-400 dark:border-gray-600",
                )}
              >
                <span
                  className={cn(
                    "h-2.5 w-2.5 rounded-full bg-blue-600 transition-transform dark:bg-blue-300",
                    selected ? "scale-100" : "scale-0",
                  )}
                />
              </span>
              {option.icon && (
                <span className="shrink-0" aria-hidden="true">
                  {option.icon}
                </span>
              )}
              <span className="truncate text-sm font-bold">{option.label}</span>
            </label>
          );
        })}
      </div>

      {helper && !error && (
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          {helper}
        </div>
      )}
      <FieldError message={error} />
    </fieldset>
  );
}
