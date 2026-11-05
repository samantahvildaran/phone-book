import { useEffect, useId, useState } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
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

type TimeUnitInputProps = {
  id?: string;
  label: string;
  value: string;
  disabled?: boolean;
  required?: boolean;
  onInput: (value: string) => void;
  onCommit: () => void;
  onStep: (amount: number) => void;
};

function toEnglishDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function normalizeTimePart(value: string, max: number) {
  const parsed = Number(toEnglishDigits(value));

  if (!value || !Number.isInteger(parsed)) return null;

  return String(Math.min(max, Math.max(0, parsed))).padStart(2, "0");
}

function splitTime(value?: string | null) {
  if (!value) return { hour: "", minute: "" };

  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value);
  if (!match) return { hour: "", minute: "" };

  return { hour: match[1], minute: match[2] };
}

function TimeUnitInput({
  id,
  label,
  value,
  disabled,
  required,
  onInput,
  onCommit,
  onStep,
}: TimeUnitInputProps) {
  return (
    <div className="flex h-9 min-w-0 flex-1 items-stretch overflow-hidden rounded-lg border border-gray-200 bg-white focus-within:border-[#3b82f6] dark:border-[#2a2a2a] dark:bg-[#111]">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        maxLength={2}
        aria-label={label}
        placeholder={label}
        disabled={disabled}
        required={required}
        onChange={(event) => {
          const nextValue = toEnglishDigits(event.target.value).replace(
            /\D/g,
            "",
          );
          onInput(nextValue);
        }}
        onBlur={onCommit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            onCommit();
            event.currentTarget.blur();
          }

          if (event.key === "ArrowUp") {
            event.preventDefault();
            onStep(1);
          }

          if (event.key === "ArrowDown") {
            event.preventDefault();
            onStep(-1);
          }
        }}
        className="min-w-0 flex-1 bg-transparent px-1 text-center text-sm font-bold text-gray-900 outline-none placeholder:text-xs placeholder:font-normal placeholder:text-gray-400 dark:text-white"
      />

      <span className="flex w-7 shrink-0 flex-col border-l border-gray-200 dark:border-[#2a2a2a]">
        <button
          type="button"
          aria-label={`افزایش ${label}`}
          disabled={disabled}
          onClick={() => onStep(1)}
          className="flex flex-1 items-center justify-center text-gray-500 transition hover:bg-gray-100 disabled:opacity-40 dark:hover:bg-[#252525]"
        >
          <ChevronUp size={13} />
        </button>
        <button
          type="button"
          aria-label={`کاهش ${label}`}
          disabled={disabled}
          onClick={() => onStep(-1)}
          className="flex flex-1 items-center justify-center border-t border-gray-200 text-gray-500 transition hover:bg-gray-100 disabled:opacity-40 dark:border-[#2a2a2a] dark:hover:bg-[#252525]"
        >
          <ChevronDown size={13} />
        </button>
      </span>
    </div>
  );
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
  const parsedValue = splitTime(value);
  const [hourInput, setHourInput] = useState(parsedValue.hour);
  const [minuteInput, setMinuteInput] = useState(parsedValue.minute);

  useEffect(() => {
    const nextTime = splitTime(value);
    setHourInput(nextTime.hour);
    setMinuteInput(nextTime.minute);
  }, [value]);

  const commit = (nextHour: string, nextMinute: string) => {
    setHourInput(nextHour);
    setMinuteInput(nextMinute);
    onChange(`${nextHour}:${nextMinute}`);
  };

  const commitHour = () => {
    const nextHour = normalizeTimePart(hourInput, 23);

    if (!nextHour) {
      setHourInput(parsedValue.hour);
      return;
    }

    commit(nextHour, normalizeTimePart(minuteInput, 59) || "00");
  };

  const commitMinute = () => {
    const nextMinute = normalizeTimePart(minuteInput, 59);

    if (!nextMinute) {
      setMinuteInput(parsedValue.minute);
      return;
    }

    commit(normalizeTimePart(hourInput, 23) || "00", nextMinute);
  };

  const step = (part: "hour" | "minute", amount: number) => {
    const max = part === "hour" ? 23 : 59;
    const currentInput = part === "hour" ? hourInput : minuteInput;
    const normalized = normalizeTimePart(currentInput, max);
    const current = normalized ? Number(normalized) : 0;
    const next = String((current + amount + max + 1) % (max + 1)).padStart(
      2,
      "0",
    );

    if (part === "hour") {
      commit(next, normalizeTimePart(minuteInput, 59) || "00");
      return;
    }

    commit(normalizeTimePart(hourInput, 23) || "00", next);
  };

  const clear = () => {
    setHourInput("");
    setMinuteInput("");
    onChange("");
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
          "flex h-12 w-full items-center gap-1.5 rounded-xl border bg-gray-50 px-2 transition",
          "focus-within:border-[#3b82f6] focus-within:ring-4 focus-within:ring-[#3b82f6]/10",
          "dark:bg-[#0a0a0a]",
          error
            ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-500/10 dark:border-red-900/70"
            : "border-gray-200 dark:border-[#1e1e1e]/50",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <TimeUnitInput
          id={`${id}-hour`}
          label="ساعت"
          value={hourInput}
          disabled={disabled}
          required={required}
          onInput={setHourInput}
          onCommit={commitHour}
          onStep={(amount) => step("hour", amount)}
        />

        <span aria-hidden="true" className="text-base font-bold text-gray-400">
          :
        </span>

        <TimeUnitInput
          label="دقیقه"
          value={minuteInput}
          disabled={disabled}
          required={required}
          onInput={setMinuteInput}
          onCommit={commitMinute}
          onStep={(amount) => step("minute", amount)}
        />

        {(value || hourInput || minuteInput) && !disabled && (
          <button
            type="button"
            onClick={clear}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-[#181818] dark:hover:text-gray-200"
            aria-label={label ? `پاک کردن ${label}` : "پاک کردن زمان"}
          >
            <X size={15} />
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
