import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

export type DropdownOption = {
  label: string;
  value: string;
  description?: string;
  disabled?: boolean;
  icon?: ReactNode;
};

type DropdownProps = {
  label?: string;
  placeholder?: string;
  value?: string;
  options: DropdownOption[];
  onChange: (value: string, option: DropdownOption) => void;
  error?: string;
  helper?: string;
  disabled?: boolean;
  searchable?: boolean;
  required?: boolean;
  containerClassName?: string;
};

export default function Dropdown({
  label,
  placeholder = "انتخاب کنید",
  value,
  options,
  onChange,
  error,
  helper,
  disabled,
  searchable = false,
  required,
  containerClassName,
}: DropdownProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedOption = options.find((item) => item.value === value);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return options;

    return options.filter((item) => {
      return (
        item.label.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
      );
    });
  }, [options, search]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!wrapperRef.current) return;

      if (!wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelect = (option: DropdownOption) => {
    if (option.disabled) return;

    onChange(option.value, option);
    setOpen(false);
    setSearch("");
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
            selectedOption
              ? "text-gray-900 dark:text-white"
              : "text-gray-400 dark:text-gray-500",
          )}
        >
          {selectedOption?.label || placeholder}
        </span>

        <ChevronDown
          size={18}
          className={cn(
            "shrink-0 text-gray-400 transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-[#1e1e1e] dark:bg-[#111]">
          {searchable && (
            <div className="border-b border-gray-100 p-2 dark:border-[#1e1e1e]">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="جستجو..."
                  className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm outline-none transition focus:border-[#3b82f6] dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-gray-500">
                موردی یافت نشد.
              </div>
            ) : (
              filteredOptions.map((option) => {
                const active = option.value === value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={option.disabled}
                    onClick={() => handleSelect(option)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right transition",
                      active
                        ? "bg-[#3b82f6]/10 text-[#3b82f6]"
                        : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#1a1a1a]",
                      option.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    {option.icon && (
                      <span className="shrink-0">{option.icon}</span>
                    )}

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {option.label}
                      </span>

                      {option.description && (
                        <span className="mt-0.5 block truncate text-xs opacity-70">
                          {option.description}
                        </span>
                      )}
                    </span>

                    {active && <Check size={17} className="shrink-0" />}
                  </button>
                );
              })
            )}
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
