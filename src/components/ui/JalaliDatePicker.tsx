import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  X,
} from "lucide-react";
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

const MIN_YEAR = 1;
const MAX_YEAR = 3177;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toPersianDigits(value: string | number) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function toEnglishDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function parseGregorian(value?: string) {
  if (!value) return null;

  const date = toEnglishDigits(value.trim()).match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/);
  if (!date) return null;
  const parts = date.slice(1).map(Number);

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
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    selectedJalali?.jy || today.jy,
  );
  const [viewMonth, setViewMonth] = useState(
    selectedJalali?.jm || today.jm,
  );
  const [yearInput, setYearInput] = useState(
    String(selectedJalali?.jy || today.jy),
  );

  useEffect(() => {
    if (selectedJalali) {
      setViewYear(selectedJalali.jy);
      setViewMonth(selectedJalali.jm);
      setYearInput(String(selectedJalali.jy));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!wrapperRef.current) return;

      if (!wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
        setMonthMenuOpen(false);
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
      setViewYear((prev) => {
        const nextYear = Math.max(MIN_YEAR, prev - 1);
        setYearInput(String(nextYear));
        return nextYear;
      });
      setViewMonth(12);
      return;
    }

    setViewMonth((prev) => prev - 1);
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((prev) => {
        const nextYear = Math.min(MAX_YEAR, prev + 1);
        setYearInput(String(nextYear));
        return nextYear;
      });
      setViewMonth(1);
      return;
    }

    setViewMonth((prev) => prev + 1);
  };

  const selectDate = (year: number, month: number, day: number) => {
    const gregorianValue = formatGregorian(year, month, day);
    const jalaliValue = formatJalali(year, month, day);

    onChange(gregorianValue, {
      jalaliValue,
      jy: year,
      jm: month,
      jd: day,
    });

    setOpen(false);
    setMonthMenuOpen(false);
  };

  const handleSelectDay = (day: number) => {
    selectDate(viewYear, viewMonth, day);
  };

  const changeYear = (year: number) => {
    const safeYear = Math.min(MAX_YEAR, Math.max(MIN_YEAR, year));
    setViewYear(safeYear);
    setYearInput(String(safeYear));
  };

  const commitYearInput = () => {
    const nextYear = Number(toEnglishDigits(yearInput));

    if (yearInput.length !== 4 || !Number.isInteger(nextYear)) {
      setYearInput(String(viewYear));
      return;
    }

    changeYear(nextYear);
  };

  const stepYear = (amount: number) => {
    const typedYear = Number(toEnglishDigits(yearInput));
    const baseYear =
      yearInput.length === 4 && Number.isInteger(typedYear)
        ? typedYear
        : viewYear;

    changeYear(baseYear + amount);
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
        onClick={() => {
          if (open) {
            setOpen(false);
            setMonthMenuOpen(false);
            return;
          }

          setOpen(true);
        }}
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
          <div className="relative mb-3 flex items-center justify-between gap-2" dir="rtl">
            <button
              type="button"
              onClick={goNextMonth}
              disabled={viewYear === MAX_YEAR && viewMonth === 12}
              aria-label="ماه بعد"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-[#1a1a1a]"
            >
              <ChevronRight size={18} />
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
              <div className="relative min-w-0">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={monthMenuOpen}
                  onClick={() => setMonthMenuOpen((prev) => !prev)}
                  className="flex h-9 min-w-[112px] items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-bold text-gray-800 transition hover:border-[#3b82f6]/50 dark:border-[#2a2a2a] dark:bg-[#0a0a0a] dark:text-white"
                >
                  <span>{MONTH_NAMES[viewMonth - 1]}</span>
                  <ChevronDown
                    size={15}
                    className={cn(
                      "shrink-0 text-gray-400 transition",
                      monthMenuOpen && "rotate-180",
                    )}
                  />
                </button>

                {monthMenuOpen && (
                  <div
                    role="listbox"
                    className="absolute right-0 top-[calc(100%+6px)] z-10 grid w-56 grid-cols-2 gap-1 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl dark:border-[#2a2a2a] dark:bg-[#151515]"
                  >
                    {MONTH_NAMES.map((month, index) => {
                      const monthNumber = index + 1;
                      const active = monthNumber === viewMonth;

                      return (
                        <button
                          key={month}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setViewMonth(monthNumber);
                            setMonthMenuOpen(false);
                          }}
                          className={cn(
                            "flex items-center justify-between rounded-lg px-2.5 py-2 text-right text-xs font-semibold transition",
                            active
                              ? "bg-[#3b82f6]/10 text-[#3b82f6]"
                              : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#202020]",
                          )}
                        >
                          {month}
                          {active && <Check size={14} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex h-9 items-stretch overflow-hidden rounded-lg border border-gray-200 bg-gray-50 focus-within:border-[#3b82f6] focus-within:ring-4 focus-within:ring-[#3b82f6]/10 dark:border-[#2a2a2a] dark:bg-[#0a0a0a]">
                <input
                  type="text"
                  inputMode="numeric"
                  value={yearInput}
                  maxLength={4}
                  aria-label="سال"
                  onChange={(event) => {
                    const nextValue = toEnglishDigits(event.target.value).replace(/\D/g, "");
                    setYearInput(nextValue);
                  }}
                  onBlur={commitYearInput}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      commitYearInput();
                      event.currentTarget.blur();
                    }
                  }}
                  className="w-[66px] bg-transparent px-2 text-center text-sm font-bold text-gray-900 outline-none dark:text-white"
                />

                <span className="flex w-7 flex-col border-r border-gray-200 dark:border-[#2a2a2a]">
                  <button
                    type="button"
                    aria-label="افزایش سال"
                    disabled={viewYear >= MAX_YEAR}
                    onClick={() => stepYear(1)}
                    className="flex flex-1 items-center justify-center text-gray-500 transition hover:bg-gray-200 disabled:opacity-30 dark:hover:bg-[#252525]"
                  >
                    <ChevronUp size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="کاهش سال"
                    disabled={viewYear <= MIN_YEAR}
                    onClick={() => stepYear(-1)}
                    className="flex flex-1 items-center justify-center border-t border-gray-200 text-gray-500 transition hover:bg-gray-200 disabled:opacity-30 dark:border-[#2a2a2a] dark:hover:bg-[#252525]"
                  >
                    <ChevronDown size={13} />
                  </button>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={goPrevMonth}
              disabled={viewYear === MIN_YEAR && viewMonth === 1}
              aria-label="ماه قبل"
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
                setYearInput(String(today.jy));
                selectDate(today.jy, today.jm, today.jd);
              }}
              className="rounded-lg bg-[#3b82f6]/10 px-3 py-2 text-xs font-semibold text-[#3b82f6] transition hover:bg-[#3b82f6]/15"
            >
              امروز
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setMonthMenuOpen(false);
              }}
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
