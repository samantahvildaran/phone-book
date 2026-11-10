import { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  Calendar as CalendarMonth,
  Loader2,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  RefreshCw,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import {
  callsApi,
  type CallHistoryItem,
  type CallHistoryPeriod,
} from "../lib/api-client";
import TextInput from "../components/ui/TextInput";
import { useCall } from "../components/calls/CallProvider";
import { useToast } from "../components/ui/ToastProvider";

type Props = {
  period: CallHistoryPeriod;
};

const periodMeta: Record<
  CallHistoryPeriod,
  {
    title: string;
    subtitle: string;
    icon:
      | typeof CalendarCheck
      | typeof CalendarDays
      | typeof CalendarRange
      | typeof CalendarMonth;
    color: string;
  }
> = {
  today: {
    title: "تماس‌های امروز",
    subtitle: "همه تماس‌های ورودی و خروجی امروز",
    icon: CalendarCheck,
    color: "emerald",
  },
  yesterday: {
    title: "تماس‌های دیروز",
    subtitle: "همه تماس‌های ورودی و خروجی دیروز",
    icon: CalendarDays,
    color: "blue",
  },
  week: {
    title: "تماس‌های هفته",
    subtitle: "همه تماس‌های ورودی و خروجی این هفته",
    icon: CalendarRange,
    color: "violet",
  },
  month: {
    title: "تماس‌های ماه",
    subtitle: "همه تماس‌های ورودی و خروجی این ماه",
    icon: CalendarMonth,
    color: "orange",
  },
};

function getDispositionClass(disposition: string) {
  switch (disposition) {
    case "ANSWERED":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
    case "NO ANSWER":
    case "BUSY":
    case "FAILED":
      return "bg-red-500/10 text-red-600 dark:text-red-400";
    default:
      return "bg-gray-500/10 text-gray-600 dark:text-gray-300";
  }
}

function getCustomerTypeClass(type?: string | null) {
  switch (type) {
    case "gold":
      return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
    case "silver":
      return "bg-gray-500/10 text-gray-600 dark:text-gray-300";
    case "bronze":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400";
    case "blacklist":
      return "bg-red-500/10 text-red-600 dark:text-red-400";
    default:
      return "bg-gray-500/10 text-gray-500";
  }
}

function formatDuration(seconds: number) {
  if (!seconds) return "-";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}:${s.toString().padStart(2, "0")}` : `${s}ث`;
}

function formatDateTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function CallReportsPage({ period }: Props) {
  const toast = useToast();
  const { startCall } = useCall();
  const meta = periodMeta[period];
  const Icon = meta.icon;

  const [items, setItems] = useState<CallHistoryItem[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    answered: 0,
    missed: 0,
    inbound: 0,
    outbound: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [serverSearch, setServerSearch] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = async () => {
    setLoading(true);
    try {
      const response = await callsApi.history({
        period,
        search: serverSearch || undefined,
        page,
        limit: 30,
      });
      setItems(response.data || []);
      setStats(response.stats || stats);
      setLastPage(response.meta?.lastPage || 1);
      setTotal(response.meta?.total || 0);
    } catch (err: any) {
      toast.error(err?.message || "خطا در دریافت گزارش تماس‌ها");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [period]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, page, serverSearch]);

  const handleSearch = () => {
    setPage(1);
    setServerSearch(search.trim());
  };

  const handleClear = () => {
    setSearch("");
    setServerSearch("");
    setPage(1);
  };

  const handleCall = (item: CallHistoryItem) => {
    if (!item.number) {
      toast.error("شماره‌ای برای تماس وجود ندارد.");
      return;
    }
    const label = item.customer?.full_name || item.number;
    startCall(item.number, label);
    toast.success(`در حال تماس با ${label}`);
  };

  const answerRate = useMemo(() => {
    if (!stats.total) return 0;
    return Math.round((stats.answered / stats.total) * 100);
  }, [stats]);

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      {/* Header */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: `color-mix(in srgb, var(--color-${meta.color}-500, #3b82f6) 10%, transparent)`,
              }}
            >
              <Icon
                size={22}
                className={`text-${meta.color}-600 dark:text-${meta.color}-400`}
              />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-gray-900 dark:text-white">
                {meta.title}
              </h1>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {meta.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={load}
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

      {/* Stats Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="کل تماس‌ها"
          value={stats.total}
          icon={<PhoneCall className="h-5 w-5 text-white" />}
          colorClass="bg-gray-700"
        />
        <StatCard
          title="پاسخ داده شده"
          value={stats.answered}
          icon={<PhoneCall className="h-5 w-5 text-white" />}
          colorClass="bg-emerald-600"
        />
        <StatCard
          title="از دست رفته"
          value={stats.missed}
          icon={<PhoneMissed className="h-5 w-5 text-white" />}
          colorClass="bg-red-600"
        />
        <StatCard
          title="ورودی"
          value={stats.inbound}
          icon={<PhoneIncoming className="h-5 w-5 text-white" />}
          colorClass="bg-blue-600"
        />
        <StatCard
          title="خروجی"
          value={stats.outbound}
          icon={<PhoneOutgoing className="h-5 w-5 text-white" />}
          colorClass="bg-violet-600"
        />
      </section>

      {/* Answer Rate */}
      <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <TrendingUp size={18} />
          </div>
          <div className="flex-1">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              نرخ پاسخگویی
            </div>
            <div className="mt-1 flex items-center gap-3">
              <div className="text-2xl font-extrabold text-gray-900 dark:text-white">
                {answerRate}%
              </div>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-[#1e1e1e]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${answerRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-3 md:flex-row">
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleSearch();
            }}
            placeholder="جستجو بر اساس شماره، نام مشتری..."
            rightIcon={<Search size={18} />}
            containerClassName="flex-1"
            disabled={loading}
          />
          <button
            type="button"
            onClick={handleSearch}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Search size={17} />
            جستجو
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            <X size={17} />
            پاک کردن فیلترها
          </button>
        </div>
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        {loading ? (
          <div className="flex h-52 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500 dark:text-gray-400">
            تماسی برای نمایش وجود ندارد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-right">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">نوع</th>
                  <th className="px-4 py-3 font-semibold">شماره</th>
                  <th className="px-4 py-3 font-semibold">مشتری</th>
                  <th className="px-4 py-3 font-semibold">داخلی</th>
                  <th className="px-4 py-3 font-semibold">زمان</th>
                  <th className="px-4 py-3 font-semibold">مدت</th>
                  <th className="px-4 py-3 font-semibold">وضعیت</th>
                  <th className="px-4 py-3 font-semibold">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm dark:divide-[#1e1e1e]/50">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-gray-50 dark:hover:bg-[#111]"
                  >
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          item.type === "inbound"
                            ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                            : "bg-violet-500/10 text-violet-600 dark:text-violet-400"
                        }`}
                      >
                        {item.type === "inbound" ? (
                          <PhoneIncoming size={13} />
                        ) : (
                          <PhoneOutgoing size={13} />
                        )}
                        {item.type === "inbound" ? "ورودی" : "خروجی"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-gray-900 dark:text-white">
                      <span dir="ltr">{item.number}</span>
                    </td>
                    <td className="px-4 py-3">
                      {item.customer ? (
                        <div>
                          <div className="font-semibold text-gray-900 dark:text-white">
                            {item.customer.full_name}
                          </div>
                          {item.customer.customer_type && (
                            <span
                              className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${getCustomerTypeClass(
                                item.customer.customer_type,
                              )}`}
                            >
                              {item.customer.customer_type === "gold"
                                ? "طلایی"
                                : item.customer.customer_type === "silver"
                                  ? "نقره‌ای"
                                  : item.customer.customer_type === "bronze"
                                    ? "برنزی"
                                    : "لیست سیاه"}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">ناشناس</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      <span dir="ltr">{item.extension || "-"}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                      {formatDateTime(item.calldate)}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {formatDuration(item.billsec || item.duration)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getDispositionClass(
                          item.disposition,
                        )}`}
                      >
                        {item.disposition_fa}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleCall(item)}
                        className="inline-flex items-center justify-center rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
                        title="تماس مجدد"
                      >
                        <PhoneCall size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs dark:border-[#1e1e1e]/50">
            <div className="text-gray-500 dark:text-gray-400">
              صفحه {page} از {lastPage} - مجموع {total} تماس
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
                disabled={page >= lastPage || loading}
                onClick={() => setPage((prev) => Math.min(prev + 1, lastPage))}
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

function StatCard({
  title,
  value,
  icon,
  colorClass,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  colorClass: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">{title}</p>
          <h3 className="mt-3 text-2xl font-extrabold text-gray-900 dark:text-white">
            {value}
          </h3>
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colorClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
