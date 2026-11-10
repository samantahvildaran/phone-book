import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
  Wrench,
} from "lucide-react";
import {
  servicesApi,
  type Service,
  type ServicesMeta,
} from "../lib/api-client";
import TextInput from "../components/ui/TextInput";
import { useToast } from "../components/ui/ToastProvider";
import ConfirmDialog from "../components/ui/ConfirmDialog";

export default function ServicesListPage() {
  const toast = useToast();

  const [services, setServices] = useState<Service[]>([]);
  const [meta, setMeta] = useState<ServicesMeta | null>(null);

  const [search, setSearch] = useState("");
  const [serverSearch, setServerSearch] = useState("");

  const [page, setPage] = useState(1);
  const [limit] = useState(30);

  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [error, setError] = useState("");

  const loadServices = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await servicesApi.list({
        search: serverSearch,
        page,
        limit,
      });

      setServices(response.data || []);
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
    loadServices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverSearch, page]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return services;

    return services.filter((item) => {
      return (
        item.name?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
      );
    });
  }, [services, search]);

  const handleServerSearch = () => {
    setPage(1);
    setServerSearch(search.trim());
  };

  const handleClearSearch = () => {
    setSearch("");
    setServerSearch("");
    setPage(1);
  };

  const openDeleteDialog = (service: Service) => {
    setDeleteTarget(service);
  };

  const closeDeleteDialog = () => {
    if (deletingId) return;

    setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setDeletingId(deleteTarget.id);

    try {
      await servicesApi.remove(deleteTarget.id);

      setServices((prev) => prev.filter((item) => item.id !== deleteTarget.id));

      toast.success("خدمت با موفقیت حذف شد.");
      setDeleteTarget(null);
    } catch (err: any) {
      const message = err?.message || "حذف خدمت انجام نشد.";

      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
        <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Wrench size={20} className="text-[#3b82f6]" />

                <h1 className="text-base font-bold text-gray-900 dark:text-white">
                  مدیریت خدمات
                </h1>
              </div>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                مشاهده و مدیریت خدمات سامانه
              </p>
            </div>

            <Link
              to="/services/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#2563eb]"
            >
              <Plus size={17} />
              افزودن خدمت
            </Link>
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
              placeholder="جستجو براساس نام یا توضیحات خدمت..."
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
          ) : filteredServices.length === 0 ? (
            <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
              خدمتی یافت نشد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-right">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">نام خدمت</th>
                    <th className="px-4 py-3 font-semibold">توضیحات</th>
                    <th className="px-4 py-3 font-semibold">پرسنل</th>
                    <th className="px-4 py-3 font-semibold">وضعیت</th>
                    <th className="px-4 py-3 font-semibold">ثبت‌کننده</th>
                    <th className="px-4 py-3 font-semibold">عملیات</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 text-sm dark:divide-[#1e1e1e]/50">
                  {filteredServices.map((service) => (
                    <tr
                      key={service.id}
                      className="transition hover:bg-gray-50 dark:hover:bg-[#111]"
                    >
                      <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                        {service.name}
                      </td>

                      <td className="max-w-[420px] px-4 py-3 text-gray-700 dark:text-gray-300">
                        <span className="line-clamp-2">
                          {service.description || "-"}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {service.personnel?.full_name || "-"}
                      </td>

                      <td className="px-4 py-3">
                        {service.is_active ? (
                          <span className="inline-flex rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-600 dark:text-green-400">
                            فعال
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400">
                            غیرفعال
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {service.creator?.name || "-"}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Link
                            to={`/services/${service.id}/edit`}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-[#3b82f6] transition hover:bg-blue-50 dark:hover:bg-blue-900/20"
                            title="ویرایش"
                          >
                            <Edit3 size={17} />
                          </Link>

                          <button
                            type="button"
                            disabled={deletingId === service.id}
                            onClick={() => openDeleteDialog(service)}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-900/20"
                            title="حذف"
                          >
                            {deletingId === service.id ? (
                              <Loader2 size={17} className="animate-spin" />
                            ) : (
                              <Trash2 size={17} />
                            )}
                          </button>
                        </div>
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
                خدمت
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف خدمت"
        message={
          deleteTarget
            ? `آیا از حذف خدمت «${deleteTarget.name}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
            : ""
        }
        confirmText="حذف خدمت"
        cancelText="انصراف"
        variant="danger"
        loading={Boolean(deletingId)}
        onCancel={closeDeleteDialog}
        onConfirm={confirmDelete}
      />
    </>
  );
}
