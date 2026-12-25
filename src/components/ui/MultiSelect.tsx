import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

export type MultiSelectOption = {
  label: string;
  value: string;
  description?: string;
  disabled?: boolean;
};

export type MultiSelectProps = {
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  value: string[];
  options: MultiSelectOption[];
  selectedOptions?: MultiSelectOption[];
  onSearchChange?: (value: string) => void;
  filterLocally?: boolean;
  emptyText?: string;
  onChange: (value: string[]) => void;
  error?: string;
  helper?: string;
  disabled?: boolean;
  loading?: boolean;
  required?: boolean;
  containerClassName?: string;
};

export default function MultiSelect({
  label,
  placeholder = "انتخاب خدمات",
  searchPlaceholder = "جستجوی خدمات...",
  value,
  options,
  selectedOptions: retainedOptions,
  onSearchChange,
  filterLocally = true,
  emptyText = "خدمتی با این عبارت پیدا نشد.",
  onChange,
  error,
  helper,
  disabled,
  loading,
  required,
  containerClassName,
}: MultiSelectProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const selectedOptions = useMemo(
    () => value.map((id) => options.find((option) => option.value === id) ?? retainedOptions?.find((option) => option.value === id) ?? { value: id, label: `خدمت ${id}` }),
    [options, retainedOptions, value],
  );

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query || !filterLocally) return options;

    return options.filter((option) => {
      return (
        option.label.toLowerCase().includes(query) ||
        option.value.toLowerCase().includes(query) ||
        option.description?.toLowerCase().includes(query)
      );
    });
  }, [options, search, filterLocally]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setSearch("");
        onSearchChange?.("");
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onSearchChange]);

  useEffect(() => {
    if (!open) return;

    const firstEnabledIndex = filteredOptions.findIndex(
      (option) => !option.disabled,
    );
    setActiveIndex(firstEnabledIndex);

  }, [open, filteredOptions]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const toggleOption = (option: MultiSelectOption) => {
    if (disabled || option.disabled) return;

    if (value.includes(option.value)) {
      onChange(value.filter((item) => item !== option.value));
      return;
    }

    onChange([...value, option.value]);
  };

  const removeOption = (optionValue: string) => {
    if (disabled) return;
    onChange(value.filter((item) => item !== optionValue));
  };

  const moveActive = (direction: 1 | -1) => {
    if (loading || filteredOptions.length === 0) return;

    let nextIndex = activeIndex;

    for (let step = 0; step < filteredOptions.length; step += 1) {
      nextIndex =
        (nextIndex + direction + filteredOptions.length) %
        filteredOptions.length;

      if (!filteredOptions[nextIndex]?.disabled) {
        setActiveIndex(nextIndex);
        return;
      }
    }
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const option = filteredOptions[activeIndex];
      if (!loading && option) toggleOption(option);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      setSearch("");
      onSearchChange?.("");
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={wrapperRef} className={cn("w-full", containerClassName)}>
      {label && (
        <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
          {label}
          {required && <span className="mr-1 text-red-500">*</span>}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => {
          if (open) { setSearch(""); onSearchChange?.(""); }
          setOpen(!open);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border bg-gray-50 px-4 py-3 text-right text-sm outline-none transition",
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
            selectedOptions.length > 0
              ? "text-gray-900 dark:text-white"
              : "text-gray-400 dark:text-gray-500",
          )}
        >
          {selectedOptions.length > 0
              ? `${selectedOptions.length} خدمت انتخاب شده`
              : placeholder}
        </span>

        <ChevronDown
          size={18}
          className={cn(
            "shrink-0 text-gray-400 transition",
            open && "rotate-180",
          )}
        />
      </button>

      {selectedOptions.length > 0 && (
        <div
          className="mt-2 flex flex-wrap gap-2"
          aria-label="خدمات انتخاب‌شده"
        >
          {selectedOptions.map((option) => (
            <span
              key={option.value}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
            >
              <span className="max-w-48 truncate">{option.label}</span>
              <button
                type="button"
                onClick={() => removeOption(option.value)}
                disabled={disabled}
                aria-label={`حذف ${option.label}`}
                className="rounded-md p-0.5 transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:hover:bg-blue-500/20"
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && !disabled && (
        <div className="mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-[#1e1e1e] dark:bg-[#111]">
          <div className="border-b border-gray-100 p-2 dark:border-[#1e1e1e]">
            <div className="relative">
              <Search
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                value={search}
                onChange={(event) => { setSearch(event.target.value); onSearchChange?.(event.target.value); }}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls={listboxId}
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm outline-none transition focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white"
              />
            </div>
          </div>

          <div
            id={listboxId}
            role="listbox"
            aria-multiselectable="true"
            className="max-h-56 overflow-y-auto p-1"
          >
            {loading ? (
              <div className="px-3 py-4 text-center text-xs text-gray-500">در حال دریافت...</div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-gray-500">
                {emptyText}
              </div>
            ) : (
              filteredOptions.map((option, index) => {
                const selected = value.includes(option.value);
                const active = index === activeIndex;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={option.disabled}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => toggleOption(option)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right transition",
                      selected
                        ? "bg-[#3b82f6]/10 text-[#3b82f6]"
                        : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#1a1a1a]",
                      active && "ring-2 ring-[#3b82f6]/20",
                      option.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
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

                    {selected && <Check size={17} className="shrink-0" />}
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
