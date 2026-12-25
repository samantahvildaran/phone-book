import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  User,
} from "lucide-react";
import TextInput from "../components/ui/TextInput";
import Dropdown from "../components/ui/Dropdown";
import { useToast } from "../components/ui/ToastProvider";
import { smsApi, type SmsLog, type SmsLogsMeta } from "../lib/api-client";

function getCustomerName(item: SmsLog) {
  if (item.customer?.full_name?.trim()) {
    return item.customer.full_name.trim();
  }

  return (
    [item.customer?.first_name, item.customer?.last_name]
      .filter(Boolean)
      .join(" ") || "-"
  );
}

function getSenderName(item: SmsLog) {
  return item.sender?.name || item.sender?.username || "-";
}

function getStatusLabel(status?: string | null) {
  switch (status) {
    case "pending":
      return "در انتظار";
    case "sent":
      return "پذیرفته‌شده توسط سرویس";
    case "failed":
      return "ارسال ناموفق";
    default:
      return status || "-";
  }
}

function getStatusClass(status?: string | null) {
  switch (status) {
    case "pending":
      return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
    case "sent":
      return "bg-green-500/10 text-green-600 dark:text-green-400";
    case "failed":
      return "bg-red-500/10 text-red-600 dark:text-red-400";
    default:
      return "bg-gray-500/10 text-gray-600 dark:text-gray-300";
  }
}

function formatDate(value?: string | null) {
  if (!value) return "-";

  return new Date(value).toLocaleString("fa-IR");
}

const statusOptions = [
  { label: "همه وضعیت‌ها", value: "" },
  { label: "در انتظار", value: "pending" },
  { label: "پذیرفته‌شده توسط سرویس", value: "sent" },
  { label: "ارسال ناموفق", value: "failed" },
];

export default function SmsLogsPage() {
  const toast = useToast();

  const [items, setItems] = useState<SmsLog[]>([]);
  const [meta, setMeta] = useState<SmsLogsMeta | null>(null);

  const [search, setSearch] = useState("");
  const [serverSearch, setServerSearch] = useState("");

  const [status, setStatus] = useState("");
  const [serverStatus, setServerStatus] = useState("");

  const [page, setPage] = useState(1);
  const [limit] = useState(30);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSmsLogs = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await smsApi.list({
        search: serverSearch,
        status: serverStatus,
        page,
        limit,
      });

      setItems(response.data || []);
      setMeta(response.meta || null);
    } catch (err: any) {
      const message = err?.message || "خطا در دریافت لیست پیامک‌ها";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSmsLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverSearch, serverStatus, page]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return items;

    return items.filter((item) => {
      return (
        item.mobile?.toLowerCase().includes(q) ||
        item.message?.toLowerCase().includes(q) ||
        item.status?.toLowerCase().includes(q) ||
        item.provider?.toLowerCase().includes(q) ||
        item.provider_error?.toLowerCase().includes(q) ||
        item.provider_error_code?.toLowerCase().includes(q) ||
        getCustomerName(item).toLowerCase().includes(q) ||
        getSenderName(item).toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const handleSearch = () => {
    setPage(1);
    setServerSearch(search.trim());
    setServerStatus(status);
  };

  const handleClear = () => {
    setSearch("");
    setServerSearch("");
    setStatus("");
    setServerStatus("");
    setPage(1);
  };

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex items-center gap-2">
          <MessageSquare size={20} className="text-[#3b82f6]" />

          <div>
            <h1 className="text-base font-bold text-gray-900 dark:text-white">
              پیامک‌ها
            </h1>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              مشاهده لیست پیامک‌های ارسال‌شده، ناموفق و در انتظار.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_auto_auto]">
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSearch();
              }
            }}
            placeholder="جستجو براساس موبایل، متن پیام، مشتری، ارسال‌کننده..."
            rightIcon={<Search size={18} />}
            disabled={loading}
          />

          <Dropdown
            value={status}
            onChange={(value) => setStatus(String(value))}
            options={statusOptions}
            placeholder="وضعیت"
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
            <RefreshCw size={17} />
            پاکسازی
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
            پیامکی یافت نشد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1400px] text-right">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">مشتری</th>
                  <th className="px-4 py-3 font-semibold">موبایل</th>
                  <th className="px-4 py-3 font-semibold">متن پیام</th>
                  <th className="px-4 py-3 font-semibold">وضعیت</th>
                  <th className="px-4 py-3 font-semibold">سرویس‌دهنده</th>
                  <th className="px-4 py-3 font-semibold">شناسه / خطای API</th>
                  <th className="px-4 py-3 font-semibold">ارسال‌کننده</th>
                  <th className="px-4 py-3 font-semibold">تاریخ ارسال</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-sm dark:divide-[#1e1e1e]/50">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-gray-50 dark:hover:bg-[#111]"
                  >
                    <td className="px-4 py-3 text-gray-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-gray-400" />
                        {getCustomerName(item)}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {item.mobile ? <span dir="ltr">{item.mobile}</span> : "-"}
                    </td>

                    <td className="max-w-[420px] px-4 py-3 text-gray-700 dark:text-gray-300">
                      <span className="line-clamp-2">
                        {item.message || "-"}
                      </span>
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
                      <div className="inline-flex items-center gap-2">
                        <Send size={15} className="text-gray-400" />
                        {item.provider || "-"}
                      </div>
                    </td>

                    <td className="max-w-[300px] px-4 py-3 text-xs text-gray-700 dark:text-gray-300">
                      {item.provider_error ? (
                        <div className="space-y-1 rounded-lg bg-red-50 p-2 text-red-700 dark:bg-red-950/30 dark:text-red-300">
                          {item.provider_error_code && <div dir="ltr" className="text-left font-mono font-bold">API: {item.provider_error_code}</div>}
                          <div className="whitespace-pre-wrap break-words">{item.provider_error}</div>
                        </div>
                      ) : item.provider_message_id ? <span dir="ltr" className="font-mono">{item.provider_message_id}</span> : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {getSenderName(item)}
                    </td>

                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {formatDate(item.sent_at || item.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs dark:border-[#1e1e1e]/50">
            <div className="text-gray-500 dark:text-gray-400">
              صفحه {meta.currentPage} از {meta.lastPage} - مجموع {meta.total}{" "}
              پیامک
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
