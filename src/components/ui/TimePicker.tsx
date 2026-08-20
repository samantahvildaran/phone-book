import { useId } from "react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

type TimePickerProps = {
  label?: string;
  value?: string | null;
  onChange: (value: string) => void;
  error?: string;
  helper?: string;
  disabled?: boolean;
  required?: boolean;
  containerClassName?: string;
};

const HOURS = Array.from({ length: 24 }, (_, index) =>
  String(index).padStart(2, "0"),
);

const MINUTES = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0"),
);

function splitTime(value?: string | null) {
  if (!value) return { hour: "", minute: "" };

  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value);
  if (!match) return { hour: "", minute: "" };

  return {
    hour: match[1],
    minute: match[2],
  };
}

export default function TimePicker({
  label,
  value,
  onChange,
  error,
  helper,
  disabled,
  required,
  containerClassName,
}: TimePickerProps) {
  const id = useId();
  const { hour, minute } = splitTime(value);

  const commit = (nextHour: string, nextMinute: string) => {
    if (!nextHour || !nextMinute) {
      onChange("");
      return;
    }

    onChange(`${nextHour}:${nextMinute}`);
  };

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <label
          htmlFor={`${id}-hour`}
          className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400"
        >
          {label}
          {required && <span className="mr-1 text-red-500">*</span>}
        </label>
      )}

      <div
        dir="ltr"
        className={cn(
          "flex h-12 w-full items-center rounded-xl border bg-gray-50 px-2 transition",
          "focus-within:border-[#3b82f6] focus-within:ring-4 focus-within:ring-[#3b82f6]/10",
          "dark:bg-[#0a0a0a]",
          error
            ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-500/10 dark:border-red-900/70"
            : "border-gray-200 dark:border-[#1e1e1e]/50",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <select
          id={`${id}-hour`}
          aria-label={label ? `${label} - ساعت` : "ساعت"}
          value={hour}
          onChange={(event) => commit(event.target.value, minute || "00")}
          disabled={disabled}
          required={required}
          className="h-full min-w-0 flex-1 bg-transparent px-2 text-center text-sm font-semibold text-gray-900 outline-none dark:text-white"
        >
          <option value="">ساعت</option>
          {HOURS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <span
          aria-hidden="true"
          className="px-1 text-base font-bold text-gray-400"
        >
          :
        </span>

        <select
          aria-label={label ? `${label} - دقیقه` : "دقیقه"}
          value={minute}
          onChange={(event) => commit(hour || "00", event.target.value)}
          disabled={disabled}
          required={required}
          className="h-full min-w-0 flex-1 bg-transparent px-2 text-center text-sm font-semibold text-gray-900 outline-none dark:text-white"
        >
          <option value="">دقیقه</option>
          {MINUTES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        {value && !disabled && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="mr-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-[#181818] dark:hover:text-gray-200"
            aria-label={label ? `پاک کردن ${label}` : "پاک کردن زمان"}
          >
            پاک
          </button>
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
}
