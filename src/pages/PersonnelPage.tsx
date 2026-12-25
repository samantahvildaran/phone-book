import { useEffect, useState, type FormEvent } from "react";
import { Edit3, Loader2, Plus, Save, Trash2, Users, X } from "lucide-react";
import { personnelApi, type Personnel, type PersonnelMeta } from "../lib/api-client";
import TextInput from "../components/ui/TextInput";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { useToast } from "../components/ui/ToastProvider";
import {
  hasErrors,
  maxLength,
  required,
  validateFields,
  type ValidationErrors,
} from "../lib/validation";

type PersonnelForm = {
  full_name: string;
  phone: string;
  position: string;
};

const emptyForm: PersonnelForm = {
  full_name: "",
  phone: "",
  position: "",
};

export default function PersonnelPage() {
  const toast = useToast();
  const [items, setItems] = useState<Personnel[]>([]);
  const [form, setForm] = useState<PersonnelForm>(emptyForm);
  const [errors, setErrors] = useState<ValidationErrors<PersonnelForm>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Personnel | null>(null);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [serverSearch, setServerSearch] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PersonnelMeta | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => { setPage(1); setServerSearch(search.trim()); }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    void personnelApi.list({ search: serverSearch, page, limit: 50 })
      .then((response) => {
        if (cancelled) return;
        setItems(response.data || []);
        setMeta(response.meta || null);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err?.message || "دریافت لیست پرسنل انجام نشد.";
        setError(message);
        toast.error(message);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverSearch, page, reloadKey]);

  const updateField = <K extends keyof PersonnelForm>(
    key: K,
    value: PersonnelForm[K],
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const validate = () =>
    validateFields(form, {
      full_name: [
        required("نام و نام خانوادگی پرسنل الزامی است."),
        maxLength(255, "نام و نام خانوادگی نباید بیشتر از ۲۵۵ کاراکتر باشد."),
      ],
      phone: [
        required("شماره تلفن پرسنل الزامی است."),
        maxLength(30, "شماره تلفن نباید بیشتر از ۳۰ کاراکتر باشد."),
      ],
      position: [
        required("سمت پرسنل الزامی است."),
        maxLength(255, "سمت نباید بیشتر از ۲۵۵ کاراکتر باشد."),
      ],
    });

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        position: form.position.trim(),
      };

      if (editingId) {
        await personnelApi.update(editingId, payload);
        toast.success("اطلاعات پرسنل بروزرسانی شد.");
      } else {
        await personnelApi.create(payload);
        setPage(1);
        toast.success("پرسنل با موفقیت ثبت شد.");
      }
      setReloadKey((key) => key + 1);
      resetForm();
    } catch (err: any) {
      toast.error(err?.message || "ذخیره اطلاعات پرسنل انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: Personnel) => {
    setEditingId(item.id);
    setForm({
      full_name: item.full_name,
      phone: item.phone,
      position: item.position,
    });
    setErrors({});
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    try {
      await personnelApi.remove(deleteTarget.id);
      if (items.length === 1 && page > 1) setPage((prev) => prev - 1);
      setReloadKey((key) => key + 1);
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      toast.success("پرسنل با موفقیت حذف شد.");
    } catch (err: any) {
      toast.error(err?.message || "حذف پرسنل انجام نشد.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-300">
            <Users size={22} />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 dark:text-white">
              افزودن پرسنل
            </h1>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              نام، شماره تلفن و سمت پرسنل را ثبت کنید.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            {editingId ? "ویرایش پرسنل" : "ثبت پرسنل جدید"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-[#171717]"
            >
              <X size={15} />
              انصراف از ویرایش
            </button>
          )}
        </div>

        <form noValidate onSubmit={submit} className="grid gap-4 md:grid-cols-3">
          <TextInput
            label="نام و نام خانوادگی"
            required
            value={form.full_name}
            onChange={(event) => updateField("full_name", event.target.value)}
            placeholder="مثلاً مریم احمدی"
            error={errors.full_name}
          />
          <TextInput
            label="شماره تلفن"
            required
            value={form.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            placeholder="شماره تلفن پرسنل"
            dir="ltr"
            className="text-left"
            error={errors.phone}
          />
          <TextInput
            label="سمت"
            required
            value={form.position}
            onChange={(event) => updateField("position", event.target.value)}
            placeholder="مثلاً پرستار"
            error={errors.position}
          />
          <div className="flex justify-end gap-3 md:col-span-3">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-700 disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:text-gray-300"
              >
                انصراف
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Save size={17} /> : <Plus size={17} />}
              {editingId ? "ذخیره تغییرات" : "ثبت پرسنل"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="border-b border-gray-100 px-5 py-4 dark:border-[#1e1e1e]/50">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">لیست پرسنل</h2>
          <div className="mt-3"><TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجوی نام، شماره تلفن یا سمت..." /></div>
        </div>
        {error ? (
          <div className="p-5 text-sm text-red-600">{error}</div>
        ) : loading ? (
          <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-blue-600" /></div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">{serverSearch ? "پرسنلی با این عبارت پیدا نشد." : "هنوز پرسنلی ثبت نشده است."}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-[#111] dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">نام و نام خانوادگی</th>
                  <th className="px-5 py-3 font-semibold">شماره تلفن</th>
                  <th className="px-5 py-3 font-semibold">سمت</th>
                  <th className="px-5 py-3 font-semibold">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1e1e1e]/50">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-[#111]">
                    <td className="px-5 py-3 font-semibold text-gray-900 dark:text-white">{item.full_name}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300" dir="ltr">{item.phone}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{item.position}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => startEdit(item)} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20" title="ویرایش"><Edit3 size={17} /></button>
                        <button type="button" onClick={() => setDeleteTarget(item)} disabled={deletingId === item.id} className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-900/20" title="حذف"><Trash2 size={17} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {meta && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs dark:border-[#1e1e1e]/50">
            <div className="text-gray-500 dark:text-gray-400">صفحه {meta.currentPage} از {meta.lastPage} - مجموع {meta.total} پرسنل</div>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((prev) => Math.max(1, prev - 1))} className="rounded-lg border border-gray-200 px-3 py-2 text-gray-700 disabled:opacity-50 dark:border-[#1e1e1e]/50 dark:text-gray-300">قبلی</button>
              <button type="button" disabled={page >= meta.lastPage || loading} onClick={() => setPage((prev) => Math.min(meta.lastPage, prev + 1))} className="rounded-lg border border-gray-200 px-3 py-2 text-gray-700 disabled:opacity-50 dark:border-[#1e1e1e]/50 dark:text-gray-300">بعدی</button>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف پرسنل"
        message={deleteTarget ? `پرسنل «${deleteTarget.full_name}» حذف شود؟` : ""}
        confirmText="حذف پرسنل"
        cancelText="انصراف"
        variant="danger"
        loading={Boolean(deletingId)}
        onCancel={() => !deletingId && setDeleteTarget(null)}
        onConfirm={remove}
      />
    </main>
  );
}
