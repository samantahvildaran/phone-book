import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  X,
  User,
  Wrench,
} from "lucide-react";
import TextInput from "../components/ui/TextInput";
import { useToast } from "../components/ui/ToastProvider";
import {
  serviceRequestsApi,
  type ServiceRequestItem,
  type ServiceRequestsMeta,
} from "../lib/api-client";

type PeriodType = "today" | "week" | "month";

type PeriodServicesPageProps = {
  period: PeriodType;
};

function getPeriodTitle(period: PeriodType) {
  switch (period) {
    case "today":
      return "خدمات امروز";
    case "week":
      return "خدمات این هفته";
    case "month":
      return "خدمات این ماه";
    default:
      return "خدمات";
  }
}

function getPeriodDescription(period: PeriodType) {
  switch (period) {
    case "today":
      return "لیست درخواست‌های خدمات ثبت‌شده برای امروز.";
    case "week":
      return "لیست درخواست‌های خدمات ثبت‌شده در هفته جاری.";
    case "month":
      return "لیست درخواست‌های خدمات ثبت‌شده در ماه جاری.";
    default:
      return "لیست درخواست‌های خدمات.";
  }
}

function getStatusLabel(status?: string | null) {
  switch (status) {
    case "pending":
      return "در انتظار";
    case "in_progress":
      return "در حال انجام";
    case "done":
    case "completed":
      return "انجام شده";
    case "cancelled":
    case "canceled":
      return "لغو شده";
    default:
      return status || "-";
  }
}

function getStatusClass(status?: string | null) {
  switch (status) {
    case "pending":
      return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
    case "in_progress":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
    case "done":
    case "completed":
      return "bg-green-500/10 text-green-600 dark:text-green-400";
    case "cancelled":
    case "canceled":
      return "bg-red-500/10 text-red-600 dark:text-red-400";
    default:
      return "bg-gray-500/10 text-gray-600 dark:text-gray-300";
  }
}

function getCustomerName(item: ServiceRequestItem) {
  const customer: any = item.customer;

  if (!customer) return "-";

  if (customer.full_name?.trim()) {
    return customer.full_name.trim();
  }

  return (
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") || "-"
  );
}

function getServiceName(item: ServiceRequestItem) {
  return item.service?.name || item.title || `درخواست شماره ${item.id}`;
}

function formatDate(value?: string | null) {
  if (!value) return "-";

  return String(value).slice(0, 10);
}

export default function PeriodServicesPage({
  period,
}: PeriodServicesPageProps) {
  const toast = useToast();

  const [items, setItems] = useState<ServiceRequestItem[]>([]);
  const [meta, setMeta] = useState<ServiceRequestsMeta | null>(null);

  const [search, setSearch] = useState("");
  const [serverSearch, setServerSearch] = useState("");

  const [page, setPage] = useState(1);
  const [limit] = useState(30);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const title = getPeriodTitle(period);
  const description = getPeriodDescription(period);

  const loadItems = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await serviceRequestsApi.list({
        period,
        search: serverSearch,
        page,
        limit,
      });

      setItems(response.data || []);
      setMeta(response.meta || null);
    } catch (err: any) {
      const message = err?.message || "خطا در دریافت لیست خدمات";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, serverSearch, page]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return items;

    return items.filter((item) => {
      const customerName = getCustomerName(item).toLowerCase();
      const serviceName = getServiceName(item).toLowerCase();

      const customer: any = item.customer;

      return (
        serviceName.includes(q) ||
        customerName.includes(q) ||
        item.status?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        customer?.mobile?.toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const handleServerSearch = () => {
    setPage(1);
    setServerSearch(search.trim());
  };

  const handleClearSearch = () => {
    setSearch("");
    setServerSearch("");
    setPage(1);
  };

  const handleRefresh = () => {
    loadItems();
  };

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays size={20} className="text-[#3b82f6]" />

              <h1 className="text-base font-bold text-gray-900 dark:text-white">
                {title}
              </h1>
            </div>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <RefreshCw size={17} />
            )}
            به‌روزرسانی
          </button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            تعداد کل
          </div>

          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {meta?.total ?? items.length}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            در حال انجام
          </div>

          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">
            {items.filter((item) => item.status === "in_progress").length}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            انجام شده
          </div>

          <div className="mt-2 text-2xl font-bold text-green-600 dark:text-green-400">
            {
              items.filter(
                (item) => item.status === "done" || item.status === "completed",
              ).length
            }
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-3 md:flex-row">
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleServerSearch();
              }
            }}
            placeholder="جستجو براساس نام مشتری، موبایل، خدمت یا وضعیت..."
            rightIcon={<Search size={18} />}
            containerClassName="flex-1"
            disabled={loading}
          />

          <button
            type="button"
            onClick={handleServerSearch}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Search size={17} />
            جستجو
          </button>

          <button
            type="button"
            onClick={handleClearSearch}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            <X size={17} />
            پاک کردن فیلترها
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        {loading ? (
          <div className="flex h-52 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
          </div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
            موردی یافت نشد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-right">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">خدمت</th>
                  <th className="px-4 py-3 font-semibold">مشتری</th>
                  <th className="px-4 py-3 font-semibold">موبایل</th>
                  <th className="px-4 py-3 font-semibold">وضعیت</th>
                  <th className="px-4 py-3 font-semibold">تاریخ درخواست</th>
                  <th className="px-4 py-3 font-semibold">توضیحات</th>
                  <th className="px-4 py-3 font-semibold">عملیات</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-sm dark:divide-[#1e1e1e]/50">
                {filteredItems.map((item) => {
                  const customer: any = item.customer;

                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-gray-50 dark:hover:bg-[#111]"
                    >
                      <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <Wrench size={16} className="text-[#3b82f6]" />
                          {getServiceName(item)}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        <div className="flex items-center gap-2">
                          <User size={16} className="text-gray-400" />
                          {getCustomerName(item)}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {customer?.mobile ? (
                          <span dir="ltr">{customer.mobile}</span>
                        ) : (
                          "-"
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(
                            item.status,
                          )}`}
                        >
                          {getStatusLabel(item.status)}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {formatDate(item.requested_at || item.created_at)}
                      </td>

                      <td className="max-w-[320px] px-4 py-3 text-gray-700 dark:text-gray-300">
                        <span className="line-clamp-2">
                          {item.description || "-"}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {customer?.id ? (
                            <Link
                              to={`/contacts/${customer.id}`}
                              className="inline-flex items-center justify-center rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
                              title="مشاهده مشتری"
                            >
                              <Eye size={17} />
                            </Link>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs dark:border-[#1e1e1e]/50">
            <div className="text-gray-500 dark:text-gray-400">
              صفحه {meta.currentPage} از {meta.lastPage} - مجموع {meta.total}{" "}
              مورد
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                className="rounded-lg border border-gray-200 px-3 py-2 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#1e1e1e]/50 dark:text-gray-300 dark:hover:bg-[#151515]"
              >
                قبلی
              </button>

              <button
                type="button"
                disabled={page >= meta.lastPage || loading}
                onClick={() =>
                  setPage((prev) => Math.min(prev + 1, meta.lastPage))
                }
                className="rounded-lg border border-gray-200 px-3 py-2 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#1e1e1e]/50 dark:text-gray-300 dark:hover:bg-[#151515]"
              >
                بعدی
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
