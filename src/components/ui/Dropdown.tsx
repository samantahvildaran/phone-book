import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2, Search } from "lucide-react";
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
  selectedOption?: DropdownOption;
  onChange: (value: string, option: DropdownOption) => void;
  error?: string;
  helper?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  loading?: boolean;
  filterLocally?: boolean;
  emptyText?: string;
  required?: boolean;
  containerClassName?: string;
};

type MenuPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

const MENU_GAP = 8;
const VIEWPORT_MARGIN = 12;
const DESIRED_MENU_HEIGHT = 320;
const MIN_MENU_HEIGHT = 140;

export default function Dropdown({
  label,
  placeholder = "انتخاب کنید",
  value,
  options,
  selectedOption: retainedOption,
  onChange,
  error,
  helper,
  disabled,
  searchable = false,
  searchPlaceholder = "جستجو...",
  onSearchChange,
  loading = false,
  filterLocally = true,
  emptyText = "موردی یافت نشد.",
  required,
  containerClassName,
}: DropdownProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);

  const selectedOption = options.find((item) => item.value === value) ??
    (retainedOption?.value === value ? retainedOption : undefined);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q || !filterLocally) return options;

    return options.filter((item) => {
      return (
        item.label.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
      );
    });
  }, [options, search, filterLocally]);

  const closeMenu = () => {
    setOpen(false);
    setSearch("");
    setMenuPosition(null);
    onSearchChange?.("");
  };

  const updateMenuPosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    const spaceBelow =
      viewportHeight - rect.bottom - MENU_GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - MENU_GAP - VIEWPORT_MARGIN;

    const openUp = spaceBelow < MIN_MENU_HEIGHT && spaceAbove > spaceBelow;

    const availableSpace = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(
      80,
      Math.min(DESIRED_MENU_HEIGHT, availableSpace),
    );

    const width = Math.min(rect.width, viewportWidth - VIEWPORT_MARGIN * 2);

    const left = Math.min(
      Math.max(rect.left, VIEWPORT_MARGIN),
      viewportWidth - width - VIEWPORT_MARGIN,
    );

    const top = openUp
      ? Math.max(VIEWPORT_MARGIN, rect.top - MENU_GAP - maxHeight)
      : rect.bottom + MENU_GAP;

    setMenuPosition({
      top,
      left,
      width,
      maxHeight,
    });
  };

  useEffect(() => {
    if (!open) return;

    updateMenuPosition();

    const handleViewportChange = () => {
      updateMenuPosition();
    };

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (wrapperRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;

      closeMenu();
    };

    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [open, onSearchChange]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      closeMenu();
      triggerRef.current?.focus();
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSelect = (option: DropdownOption) => {
    if (option.disabled) return;

    onChange(option.value, option);
    closeMenu();
    triggerRef.current?.focus();
  };

  const menu =
    open && menuPosition
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="fixed z-[9999] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-[#1e1e1e] dark:bg-[#111]"
            style={{
              top: menuPosition.top,
              left: menuPosition.left,
              width: menuPosition.width,
              maxHeight: menuPosition.maxHeight,
            }}
          >
            {searchable && (
              <div className="border-b border-gray-100 p-2 dark:border-[#1e1e1e]">
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      onSearchChange?.(event.target.value);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.preventDefault();
                    }}
                    placeholder={searchPlaceholder}
                    autoFocus
                    className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm outline-none transition focus:border-[#3b82f6] dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white"
                  />
                </div>
              </div>
            )}

            <div
              className="overflow-y-auto p-1"
              style={{
                maxHeight: searchable
                  ? Math.max(80, menuPosition.maxHeight - 57)
                  : menuPosition.maxHeight,
              }}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2 px-3 py-4 text-xs text-gray-500">
                  <Loader2 size={16} className="animate-spin" />
                  در حال دریافت...
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-gray-500">
                  {emptyText}
                </div>
              ) : (
                filteredOptions.map((option) => {
                  const active = option.value === value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={active}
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
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div
        ref={wrapperRef}
        className={cn("relative w-full", containerClassName)}
      >
        {label && (
          <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
            {label}
            {required && <span className="mr-1 text-red-500">*</span>}
          </label>
        )}

        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => {
            if (open) {
              closeMenu();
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

        {helper && !error && (
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {helper}
          </div>
        )}

        <FieldError message={error} />
      </div>

      {menu}
    </>
  );
}
