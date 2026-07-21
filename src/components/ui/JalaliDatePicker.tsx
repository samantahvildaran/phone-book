import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  jalaaliMonthLength,
  toGregorian,
  toJalaali,
} from "jalaali-js";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

type JalaliDatePickerProps = {
  label?: string;
  value?: string;
  onChange: (
    gregorianValue: string,
    meta: {
      jalaliValue: string;
      jy: number;
      jm: number;
      jd: number;
    },
  ) => void;
  placeholder?: string;
  error?: string;
  helper?: string;
  disabled?: boolean;
  required?: boolean;
  containerClassName?: string;
};

const WEEK_DAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const MONTH_NAMES = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toPersianDigits(value: string | number) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function parseGregorian(value?: string) {
  if (!value) return null;

  const parts = value.split("-").map(Number);

  if (parts.length !== 3) return null;

  const [gy, gm, gd] = parts;

  if (!gy || !gm || !gd) return null;

  return { gy, gm, gd };
}

function gregorianToJalali(value?: string) {
  const parsed = parseGregorian(value);

  if (!parsed) return null;

  return toJalaali(parsed.gy, parsed.gm, parsed.gd);
}

function getTodayJalali() {
  const date = new Date();

  return toJalaali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  );
}

function formatJalali(jy: number, jm: number, jd: number) {
  return `${jy}/${pad(jm)}/${pad(jd)}`;
}

function formatGregorian(jy: number, jm: number, jd: number) {
  const g = toGregorian(jy, jm, jd);

  return `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`;
}

function getFirstDayOffset(jy: number, jm: number) {
  const g = toGregorian(jy, jm, 1);
  const date = new Date(g.gy, g.gm - 1, g.gd);

  // JS: Sunday=0 ... Saturday=6
  // Persian calendar display: Saturday=0 ... Friday=6
  return (date.getDay() + 1) % 7;
}

export default function JalaliDatePicker({
  label,
  value,
  onChange,
  placeholder = "انتخاب تاریخ",
  error,
  helper,
  disabled,
  required,
  containerClassName,
}: JalaliDatePickerProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const selectedJalali = gregorianToJalali(value);
  const today = getTodayJalali();

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    selectedJalali?.jy || today.jy,
  );
  const [viewMonth, setViewMonth] = useState(
    selectedJalali?.jm || today.jm,
  );

  useEffect(() => {
    if (selectedJalali) {
      setViewYear(selectedJalali.jy);
      setViewMonth(selectedJalali.jm);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!wrapperRef.current) return;

      if (!wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const displayValue = selectedJalali
    ? toPersianDigits(
        formatJalali(selectedJalali.jy, selectedJalali.jm, selectedJalali.jd),
      )
    : "";

  const days = useMemo(() => {
    const monthLength = jalaaliMonthLength(viewYear, viewMonth);
    const offset = getFirstDayOffset(viewYear, viewMonth);

    const result: Array<number | null> = [];

    for (let i = 0; i < offset; i += 1) {
      result.push(null);
    }

    for (let day = 1; day <= monthLength; day += 1) {
      result.push(day);
    }

    return result;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((prev) => prev - 1);
      setViewMonth(12);
      return;
    }

    setViewMonth((prev) => prev - 1);
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((prev) => prev + 1);
      setViewMonth(1);
      return;
    }

    setViewMonth((prev) => prev + 1);
  };

  const handleSelectDay = (day: number) => {
    const gregorianValue = formatGregorian(viewYear, viewMonth, day);
    const jalaliValue = formatJalali(viewYear, viewMonth, day);

    onChange(gregorianValue, {
      jalaliValue,
      jy: viewYear,
      jm: viewMonth,
      jd: day,
    });

    setOpen(false);
  };

  const handleClear = () => {
    onChange("", {
      jalaliValue: "",
      jy: 0,
      jm: 0,
      jd: 0,
    });
  };

  return (
    <div ref={wrapperRef} className={cn("relative w-full", containerClassName)}>
      {label && (
        <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
          {label}
          {required && <span className="mr-1 text-red-500">*</span>}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-12 w-full items-center justify-between rounded-xl border bg-gray-50 px-4 text-right text-sm outline-none transition",
          "focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10",
          "dark:bg-[#0a0a0a]",
          error
            ? "border-red-300 dark:border-red-900/70"
            : "border-gray-200 dark:border-[#1e1e1e]/50",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <span
          className={cn(
            "truncate",
            displayValue
              ? "text-gray-900 dark:text-white"
              : "text-gray-400 dark:text-gray-500",
          )}
        >
          {displayValue || placeholder}
        </span>

        <span className="flex items-center gap-2 text-gray-400">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={(event) => {
                event.stopPropagation();
                handleClear();
              }}
              className="rounded-lg p-1 transition hover:bg-gray-200 dark:hover:bg-[#222]"
            >
              <X size={15} />
            </span>
          )}

          <CalendarDays size={18} />
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-full min-w-[320px] overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 shadow-2xl dark:border-[#1e1e1e] dark:bg-[#111]">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goNextMonth}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-[#1a1a1a]"
            >
              <ChevronRight size={18} />
            </button>

            <div className="text-sm font-bold text-gray-900 dark:text-white">
              {MONTH_NAMES[viewMonth - 1]} {toPersianDigits(viewYear)}
            </div>

            <button
              type="button"
              onClick={goPrevMonth}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-[#1a1a1a]"
            >
              <ChevronLeft size={18} />
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1">
            {WEEK_DAYS.map((day) => (
              <div
                key={day}
                className="flex h-8 items-center justify-center text-xs font-bold text-gray-400"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} className="h-9" />;
              }

              const selected =
                selectedJalali?.jy === viewYear &&
                selectedJalali?.jm === viewMonth &&
                selectedJalali?.jd === day;

              const isToday =
                today.jy === viewYear &&
                today.jm === viewMonth &&
                today.jd === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-lg text-sm font-semibold transition",
                    selected
                      ? "bg-[#3b82f6] text-white shadow-lg shadow-blue-500/20"
                      : "text-gray-700 hover:bg-blue-50 hover:text-[#3b82f6] dark:text-gray-300 dark:hover:bg-blue-900/20",
                    isToday &&
                      !selected &&
                      "border border-[#3b82f6]/50 text-[#3b82f6]",
                  )}
                >
                  {toPersianDigits(day)}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-[#1e1e1e]">
            <button
              type="button"
              onClick={() => {
                setViewYear(today.jy);
                setViewMonth(today.jm);
                handleSelectDay(today.jd);
              }}
              className="rounded-lg bg-[#3b82f6]/10 px-3 py-2 text-xs font-semibold text-[#3b82f6] transition hover:bg-[#3b82f6]/15"
            >
              امروز
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 dark:hover:bg-[#1a1a1a]"
            >
              بستن
            </button>
          </div>
        </div>
      )}

      {helper && !error && (
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          {helper}
        </div>
      )}

      <FieldError message={error} />
    </div>
  );
}