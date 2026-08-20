import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  FilePlus2,
  Filter,
  FolderOpen,
  Loader2,
  Lock,
  Pencil,
  RotateCcw,
  Search,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toJalaali } from "jalaali-js";
import {
  casesApi,
  contactsApi,
  servicesApi,
  type CustomerCase,
  type CustomerCasesMeta,
  type CustomerCaseStatus,
} from "../../lib/api-client";
import Dropdown, { type DropdownOption } from "../../components/ui/Dropdown";
import { useToast } from "../../components/ui/ToastProvider";

const CASES_PAGE_SIZE = 6;

function toPersianDigits(value: string | number) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatJalaliDate(value?: string | null) {
  if (!value) return "-";
  const [gy, gm, gd] = value.slice(0, 10).split("-").map(Number);
  if (!gy || !gm || !gd) return value;

  try {
    const j = toJalaali(gy, gm, gd);
    return toPersianDigits(`${j.jy}/${pad(j.jm)}/${pad(j.jd)}`);
  } catch {
    return value;
  }
}

function paymentMethodLabel(value?: "cash" | "check" | "card_reader" | null) {
  switch (value) {
    case "cash":
      return "نقد";
    case "check":
      return "چک";
    case "card_reader":
      return "کارت‌خوان";
    default:
      return "-";
  }
}

function StatusBadge({ status }: { status: CustomerCaseStatus }) {
  const final = status === "final";

  return (
    <span
      className={
        final
          ? "inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400"
          : "inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-400"
      }
    >
      {final ? <Lock size={13} /> : <FolderOpen size={13} />}
      {final ? "نهایی" : "موقت"}
    </span>
  );
}

const statusOptions: DropdownOption[] = [
  { label: "همه وضعیت‌ها", value: "" },
  { label: "ثبت موقت", value: "draft" },
  { label: "ثبت نهایی", value: "final" },
];

const paymentOptions: DropdownOption[] = [
  { label: "همه روش‌های پرداخت", value: "" },
  { label: "نقد", value: "cash" },
  { label: "چک", value: "check" },
  { label: "کارت‌خوان", value: "card_reader" },
];

export default function CasesListPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const customerIdFromUrl = searchParams.get("customer_id") || "";

  const [items, setItems] = useState<CustomerCase[]>([]);
  const [meta, setMeta] = useState<CustomerCasesMeta | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | CustomerCaseStatus>("");
  const [serviceId, setServiceId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [customerId, setCustomerId] = useState(customerIdFromUrl);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerOptions, setCustomerOptions] = useState<DropdownOption[]>([
    { label: "همه مشتریان", value: "" },
  ]);
  const [selectedCustomerOption, setSelectedCustomerOption] =
    useState<DropdownOption | null>(null);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [serviceOptions, setServiceOptions] = useState<DropdownOption[]>([
    { label: "همه خدمات", value: "" },
  ]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtersLoading, setFiltersLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const effectiveCustomerId = customerId ? Number(customerId) : undefined;

  const activeFilterCount = useMemo(() => {
    return [
      Boolean(search.trim()),
      Boolean(effectiveCustomerId),
      Boolean(status),
      Boolean(serviceId),
      Boolean(paymentMethod),
    ].filter(Boolean).length;
  }, [search, effectiveCustomerId, status, serviceId, paymentMethod]);

  useEffect(() => {
    let cancelled = false;

    const loadServices = async () => {
      setFiltersLoading(true);

      try {
        const response = await servicesApi.list({ limit: 100 });

        if (!cancelled) {
          setServiceOptions([
            { label: "همه خدمات", value: "" },
            ...response.data.map((service) => ({
              label: service.name,
              value: String(service.id),
              description: service.is_active ? "فعال" : "غیرفعال",
            })),
          ]);
        }
      } catch {
        if (!cancelled) {
          setServiceOptions([{ label: "همه خدمات", value: "" }]);
        }
      } finally {
        if (!cancelled) setFiltersLoading(false);
      }
    };

    void loadServices();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setCustomerId(customerIdFromUrl);
  }, [customerIdFromUrl]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCustomersLoading(true);

      try {
        const response = await contactsApi.list({
          search: customerSearch.trim() || undefined,
          limit: 30,
        });

        if (!cancelled) {
          setCustomerOptions([
            { label: "همه مشتریان", value: "" },
            ...response.data.map((customer) => ({
              label:
                customer.full_name ||
                [customer.first_name, customer.last_name]
                  .filter(Boolean)
                  .join(" ") ||
                `مشتری ${customer.id}`,
              value: String(customer.id),
              description: [customer.mobile, customer.company]
                .filter(Boolean)
                .join(" • "),
            })),
          ]);
        }
      } catch {
        if (!cancelled) {
          setCustomerOptions([{ label: "همه مشتریان", value: "" }]);
        }
      } finally {
        if (!cancelled) setCustomersLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [customerSearch]);

  useEffect(() => {
    if (!customerId) {
      setSelectedCustomerOption(null);
      return;
    }

    if (customerOptions.some((option) => option.value === customerId)) {
      return;
    }

    let cancelled = false;

    const loadSelectedCustomer = async () => {
      try {
        const response = await contactsApi.show(Number(customerId));
        const customer = response.data.customer;

        if (!cancelled) {
          setSelectedCustomerOption({
            label:
              customer.full_name ||
              [customer.first_name, customer.last_name]
                .filter(Boolean)
                .join(" ") ||
              `مشتری ${customer.id}`,
            value: String(customer.id),
            description: [customer.mobile, customer.company]
              .filter(Boolean)
              .join(" • "),
          });
        }
      } catch {
        if (!cancelled) setSelectedCustomerOption(null);
      }
    };

    void loadSelectedCustomer();

    return () => {
      cancelled = true;
    };
  }, [customerId, customerOptions]);

  const effectiveCustomerOptions = useMemo(() => {
    if (
      selectedCustomerOption &&
      !customerOptions.some(
        (option) => option.value === selectedCustomerOption.value,
      )
    ) {
      return [
        customerOptions[0],
        selectedCustomerOption,
        ...customerOptions.slice(1),
      ];
    }

    return customerOptions;
  }, [customerOptions, selectedCustomerOption]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const response = await casesApi.list({
          search: search.trim() || undefined,
          customer_id: effectiveCustomerId,
          service_id: serviceId ? Number(serviceId) : undefined,
          status: status || undefined,
          payment_method: paymentMethod
            ? (paymentMethod as "cash" | "check" | "card_reader")
            : undefined,
          page,
          limit: CASES_PAGE_SIZE,
        });

        if (!cancelled) {
          setItems(response.data);
          setMeta(response.meta);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          const message =
            error instanceof Error
              ? error.message
              : "دریافت لیست پرونده‌ها انجام نشد.";

          setItems([]);
          setMeta(null);
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    search,
    effectiveCustomerId,
    serviceId,
    status,
    paymentMethod,
    page,
    toast,
    reloadKey,
  ]);

  const updateCustomerFilter = (value: string) => {
    setCustomerId(value);
    setPage(1);

    const next = new URLSearchParams(searchParams);

    if (value) {
      next.set("customer_id", value);
    } else {
      next.delete("customer_id");
      setSelectedCustomerOption(null);
    }

    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setServiceId("");
    setPaymentMethod("");
    setCustomerId("");
    setCustomerSearch("");
    setSelectedCustomerOption(null);
    setPage(1);

    const next = new URLSearchParams(searchParams);
    next.delete("customer_id");
    setSearchParams(next, { replace: true });
  };

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-[#3b82f6]">
              <FolderOpen size={22} />
            </span>
            <div>
              <h1 className="text-base font-bold text-gray-900 dark:text-white">
                پرونده‌ها
              </h1>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                جستجو و فیلتر پرونده‌ها بر اساس مشتری، خدمت، وضعیت و نحوه پرداخت
              </p>
            </div>
          </div>

          <Link
            to={
              effectiveCustomerId
                ? `/cases/new?customer_id=${effectiveCustomerId}`
                : "/cases/new"
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2563eb]"
          >
            <FilePlus2 size={17} />
            افزودن پرونده
          </Link>
        </div>
      </section>

      {error && (
        <section className="rounded-xl border border-red-100 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-900/10">
          <div className="text-sm font-semibold text-red-700 dark:text-red-300">
            دریافت لیست پرونده‌ها انجام نشد.
          </div>
          <div className="mt-1 text-xs leading-6 text-red-600 dark:text-red-400">
            {error}
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-3 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 dark:border-red-900/60 dark:bg-[#111] dark:text-red-300"
          >
            تلاش مجدد
          </button>
        </section>
      )}

      <section className="rounded-xl border border-gray-200 bg-white dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="border-b border-gray-100 p-4 dark:border-[#1e1e1e]/50">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
              <Filter size={17} className="text-[#3b82f6]" />
              فیلترهای جدول
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs text-[#3b82f6]">
                  {toPersianDigits(activeFilterCount)} فیلتر فعال
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              disabled={activeFilterCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#222] dark:text-gray-300 dark:hover:bg-[#151515]"
            >
              <RotateCcw size={14} />
              پاک کردن فیلترها
            </button>
          </div>

          <div className="grid gap-3 xl:grid-cols-12">
            <div className="relative xl:col-span-4">
              <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-400">
                جستجوی سریع
              </label>
              <Search
                size={18}
                className="absolute right-3 top-[38px] text-gray-400"
              />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="شماره پرونده، نام، موبایل، کد ملی، پزشک..."
                className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 pr-10 pl-4 text-sm outline-none transition focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white"
              />
            </div>

            <Dropdown
              label="مشتری"
              value={customerId}
              options={effectiveCustomerOptions}
              onChange={(value) => updateCustomerFilter(value)}
              searchable
              searchPlaceholder="جستجوی نام، موبایل، تلفن یا شرکت..."
              onSearchChange={setCustomerSearch}
              loading={customersLoading}
              filterLocally={false}
              emptyText="مشتری‌ای پیدا نشد."
              placeholder="همه مشتریان"
              containerClassName="xl:col-span-3"
            />

            <Dropdown
              label="خدمت"
              value={serviceId}
              options={serviceOptions}
              onChange={(value) => {
                setServiceId(value);
                setPage(1);
              }}
              searchable
              disabled={filtersLoading}
              placeholder={filtersLoading ? "در حال دریافت..." : "همه خدمات"}
              containerClassName="xl:col-span-2"
            />

            <Dropdown
              label="وضعیت"
              value={status}
              options={statusOptions}
              onChange={(value) => {
                setStatus(value as "" | CustomerCaseStatus);
                setPage(1);
              }}
              containerClassName="xl:col-span-1"
            />

            <Dropdown
              label="نحوه پرداخت"
              value={paymentMethod}
              options={paymentOptions}
              onChange={(value) => {
                setPaymentMethod(value);
                setPage(1);
              }}
              containerClassName="xl:col-span-2"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#3b82f6]" />
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
            پرونده‌ای با فیلترهای انتخاب‌شده پیدا نشد.
          </div>
        ) : (
          <>
            <div className="hidden lg:block">
              <table className="w-full table-fixed text-right text-sm">
                <colgroup>
                  <col className="w-[12%]" />
                  <col className="w-[9%]" />
                  <col className="w-[18%]" />
                  <col className="w-[18%]" />
                  <col className="w-[12%]" />
                  <col className="w-[10%]" />
                  <col className="w-[10%]" />
                  <col className="w-[11%]" />
                </colgroup>

                <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-[#0a0a0a] dark:text-gray-400">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">شماره پرونده</th>
                    <th className="px-3 py-2.5 font-semibold">وضعیت</th>
                    <th className="px-3 py-2.5 font-semibold">مشتری</th>
                    <th className="px-3 py-2.5 font-semibold">خدمات</th>
                    <th className="px-3 py-2.5 font-semibold">نوع مأموریت</th>
                    <th className="px-3 py-2.5 font-semibold">نحوه پرداخت</th>
                    <th className="px-3 py-2.5 font-semibold">تاریخ مأموریت</th>
                    <th className="px-3 py-2.5 font-semibold">عملیات</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-[#1e1e1e]/50">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-[#111]"
                    >
                      <td className="break-words px-3 py-2.5 align-top font-semibold text-gray-900 dark:text-white">
                        {item.case_number
                          ? toPersianDigits(item.case_number)
                          : "-"}
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="min-w-0 px-3 py-2.5 align-top">
                        <div className="break-words font-semibold text-gray-900 dark:text-white">
                          {item.customer?.full_name || "-"}
                        </div>
                        <div
                          dir="ltr"
                          className="mt-1 truncate text-left text-xs text-gray-500"
                          title={item.customer?.mobile || ""}
                        >
                          {item.customer?.mobile || ""}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        <div className="flex min-w-0 flex-wrap gap-1.5">
                          {(item.services || []).length > 0
                            ? item.services.map((service) => (
                                <span
                                  key={service.id}
                                  title={service.name}
                                  className="max-w-full truncate rounded-md bg-blue-500/10 px-2 py-1 text-xs font-semibold text-[#3b82f6]"
                                >
                                  {service.name}
                                </span>
                              ))
                            : "-"}
                        </div>
                      </td>

                      <td className="break-words px-3 py-2.5 align-top text-gray-600 dark:text-gray-300">
                        {item.mission_type || "-"}
                      </td>

                      <td className="break-words px-3 py-2.5 align-top text-gray-600 dark:text-gray-300">
                        {paymentMethodLabel(item.payment_method)}
                      </td>

                      <td className="break-words px-3 py-2.5 align-top text-gray-600 dark:text-gray-300">
                        {formatJalaliDate(item.mission_date || item.case_date)}
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        <div className="flex flex-col items-stretch gap-1.5 xl:flex-row xl:flex-wrap">
                          <Link
                            to={`/cases/${item.id}`}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-gray-200 px-2 py-2 text-[11px] font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-[#222] dark:text-gray-300 dark:hover:bg-[#151515]"
                          >
                            <Eye size={14} />
                            جزئیات
                          </Link>

                          {item.status === "draft" && (
                            <Link
                              to={`/cases/${item.id}/edit`}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-500/10 px-2 py-2 text-[11px] font-semibold text-[#3b82f6] transition hover:bg-blue-500/15"
                            >
                              <Pencil size={14} />
                              ویرایش
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-3 lg:hidden">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-gray-500">شماره پرونده</div>
                      <div className="mt-1 font-bold text-gray-900 dark:text-white">
                        {item.case_number
                          ? toPersianDigits(item.case_number)
                          : "-"}
                      </div>
                    </div>

                    <StatusBadge status={item.status} />
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="text-xs text-gray-500">مشتری</div>
                      <div className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white">
                        {item.customer?.full_name || "-"}
                      </div>
                      {item.customer?.mobile && (
                        <div
                          dir="ltr"
                          className="mt-1 text-left text-xs text-gray-500"
                        >
                          {item.customer.mobile}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-xs text-gray-500">تاریخ مأموریت</div>
                      <div className="mt-1 text-sm text-gray-800 dark:text-gray-200">
                        {formatJalaliDate(item.mission_date || item.case_date)}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-gray-500">نوع مأموریت</div>
                      <div className="mt-1 break-words text-sm text-gray-800 dark:text-gray-200">
                        {item.mission_type || "-"}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-gray-500">نحوه پرداخت</div>
                      <div className="mt-1 text-sm text-gray-800 dark:text-gray-200">
                        {paymentMethodLabel(item.payment_method)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 text-xs text-gray-500">خدمات</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(item.services || []).length > 0 ? (
                        item.services.map((service) => (
                          <span
                            key={service.id}
                            className="rounded-md bg-blue-500/10 px-2 py-1 text-xs font-semibold text-[#3b82f6]"
                          >
                            {service.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-gray-500">-</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-200 pt-3 dark:border-[#222]">
                    <Link
                      to={`/cases/${item.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 dark:border-[#222] dark:text-gray-300"
                    >
                      <Eye size={15} />
                      جزئیات
                    </Link>

                    {item.status === "draft" && (
                      <Link
                        to={`/cases/${item.id}/edit`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-semibold text-[#3b82f6]"
                      >
                        <Pencil size={15} />
                        ویرایش
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {meta && (
          <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 text-xs dark:border-[#1e1e1e]/50 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-gray-500">
              {toPersianDigits(meta.total)} پرونده
            </span>

            {meta.lastPage > 1 && (
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-gray-200 px-3 py-2 disabled:opacity-40 dark:border-[#222]"
                >
                  قبلی
                </button>
                <span className="text-gray-500">
                  صفحه {toPersianDigits(meta.currentPage)} از{" "}
                  {toPersianDigits(meta.lastPage)}
                </span>
                <button
                  type="button"
                  disabled={page >= meta.lastPage || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-200 px-3 py-2 disabled:opacity-40 dark:border-[#222]"
                >
                  بعدی
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
