import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Loader2, Search } from "lucide-react";
import { contactsApi, CONTACTS_PAGE_SIZE, type CustomerLookup } from "../../lib/api-client";
import { cn } from "../../lib/utils";
import FieldError from "../ui/FieldError";

type CustomerSearchSelectProps = {
  value: CustomerLookup | null;
  onChange: (customer: CustomerLookup) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
};

function customerLabel(customer: CustomerLookup) {
  return customer.full_name || customer.first_name || `مشتری ${customer.id}`;
}

export default function CustomerSearchSelect({
  value,
  onChange,
  error,
  required,
  disabled,
}: CustomerSearchSelectProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listId = useId();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<CustomerLookup[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setSearch("");
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const controller = new AbortController();
    setItems([]);
    setLoading(true);
    setLoadError("");
    setActiveIndex(-1);
    const timer = window.setTimeout(async () => {

      try {
        const response = await contactsApi.list({
          search: search.trim() || undefined,
          page: 1,
          limit: CONTACTS_PAGE_SIZE,
          scope: "lookup",
          signal: controller.signal,
        });

        if (!cancelled) {
          setItems(response.data);
          setActiveIndex(response.data.length > 0 ? 0 : -1);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setItems([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : "دریافت لیست مشتریان انجام نشد.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, search]);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => searchRef.current?.focus(), 0);
  }, [open]);

  const selectCustomer = (customer: CustomerLookup) => {
    onChange(customer);
    setOpen(false);
    setSearch("");
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      setSearch("");
      return;
    }

    if (event.key === "Enter") event.preventDefault();
    if (loading || items.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1 + items.length) % items.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + items.length) % items.length);
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const customer = items[activeIndex];
      if (customer) selectCustomer(customer);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
        مشتری
        {required && <span className="mr-1 text-red-500">*</span>}
      </label>

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((previous) => !previous)}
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
        <span className="min-w-0 flex-1">
          {value ? (
            <span className="block min-w-0">
              <span className="block truncate font-semibold text-gray-900 dark:text-white">
                {customerLabel(value)}
              </span>
              <span
                dir="ltr"
                className="mt-0.5 block truncate text-xs text-gray-500"
              >
                {value.mobile}
              </span>
            </span>
          ) : (
            <span className="text-gray-400 dark:text-gray-500">
              انتخاب مشتری
            </span>
          )}
        </span>

        <ChevronDown
          size={18}
          className={cn(
            "shrink-0 text-gray-400 transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open && !disabled && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-[#1e1e1e] dark:bg-[#111]">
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
                onChange={(event) => {
                  setItems([]);
                  setLoading(true);
                  setActiveIndex(-1);
                  setLoadError("");
                  setSearch(event.target.value);
                }}
                onKeyDown={handleKeyDown}
                placeholder="جستجو با نام، نام خانوادگی، موبایل یا تلفن..."
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm outline-none transition focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white"
              />
            </div>
          </div>

          <div
            id={listId}
            role="listbox"
            className="max-h-72 overflow-y-auto p-1"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-3 py-5 text-xs text-gray-500">
                <Loader2 size={16} className="animate-spin" />
                در حال جستجو...
              </div>
            ) : loadError ? (
              <div className="px-3 py-5 text-center text-xs text-red-500">
                {loadError}
              </div>
            ) : items.length === 0 ? (
              <div className="px-3 py-5 text-center text-xs text-gray-500">
                مشتری پیدا نشد.
              </div>
            ) : (
              items.map((customer, index) => {
                const selected = value?.id === customer.id;
                const active = activeIndex === index;

                return (
                  <button
                    key={customer.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectCustomer(customer)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right transition",
                      selected
                        ? "bg-[#3b82f6]/10 text-[#3b82f6]"
                        : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#1a1a1a]",
                      active && "ring-2 ring-[#3b82f6]/20",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {customerLabel(customer)}
                      </span>
                      <span
                        dir="ltr"
                        className="mt-0.5 block truncate text-xs opacity-70"
                      >
                        {customer.mobile}
                        {customer.phone ? ` • ${customer.phone}` : ""}
                      </span>
                    </span>
                    {selected && <Check size={17} className="shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      <FieldError message={error} />
    </div>
  );
}
