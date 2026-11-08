import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";
import { usersApi, type ManagedUser } from "../lib/api-client";
import TextInput from "../components/ui/TextInput";
import PasswordInput from "../components/ui/PasswordInput";
import Checkbox from "../components/ui/Checkbox";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { useToast } from "../components/ui/ToastProvider";
import { useUser } from "../hooks/useUser";

type FormState = {
  id?: number;
  name: string;
  username: string;
  mobile: string;
  password: string;
  permissions: string[];
};

const emptyForm: FormState = {
  name: "",
  username: "",
  mobile: "",
  password: "",
  permissions: [],
};

export default function UserManagementPage() {
  const toast = useToast();
  const { isAdmin } = useUser();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [permissionOptions, setPermissionOptions] = useState<Record<string, string>>({});
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const response = await usersApi.list();
      setUsers(response.data);
      setPermissionOptions(response.permissions);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "دریافت کاربران انجام نشد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // The profile request determines admin visibility before loading this protected collection.
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
    if (isAdmin) void load();
  }, [isAdmin]);

  const setField = (key: keyof FormState, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const togglePermission = (permission: string) => {
    setForm((previous) => ({
      ...previous,
      permissions: previous.permissions.includes(permission)
        ? previous.permissions.filter((item) => item !== permission)
        : [...previous.permissions, permission],
    }));
  };

  const submit = async () => {
    if (!form.name.trim() || !form.username.trim() || !form.mobile.trim()) {
      toast.error("نام، نام کاربری و شماره تماس الزامی است.");
      return;
    }
    if (!form.id && form.password.length < 8) {
      toast.error("رمز عبور کاربر جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        username: form.username.trim(),
        mobile: form.mobile.trim(),
        ...(form.password ? { password: form.password } : {}),
        permissions: form.permissions,
      };
      if (form.id) {
        await usersApi.update(form.id, payload);
        toast.success("کاربر ویرایش شد.");
      } else {
        await usersApi.create({ ...payload, password: form.password });
        toast.success("کاربر ایجاد شد.");
      }
      setForm(emptyForm);
      await load();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "ذخیره کاربر انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  const removeUser = (user: ManagedUser) => {
    setDeleteTarget(user);
  };

  const confirmRemoveUser = async () => {
    if (!deleteTarget) return;

    const user = deleteTarget;
    setDeletingId(user.id);
    try {
      const response = await usersApi.remove(user.id);
      if (form.id === user.id) setForm(emptyForm);
      toast.success(response.message || "کاربر حذف شد.");
      await load();
      setDeleteTarget(null);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "حذف کاربر انجام نشد.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!isAdmin) {
    return <main className="p-6 text-sm text-gray-500">این بخش فقط برای ادمین اصلی قابل مشاهده است.</main>;
  }

  return (
    <main className="max-w-5xl space-y-4 p-4 sm:p-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-[#222] dark:bg-[#0f0f0f]">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-blue-600" size={22} />
          <div>
            <h1 className="text-base font-bold text-gray-900 dark:text-white">تعریف کاربر و سطح دسترسی</h1>
            <p className="mt-1 text-xs text-gray-500">دسترسی حذف پرونده نهایی را فقط به افراد مورد اعتماد بدهید.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-[#222] dark:bg-[#0f0f0f]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">{form.id ? "ویرایش کاربر" : "کاربر جدید"}</h2>
          {form.id && <button className="text-xs text-blue-600" onClick={() => setForm(emptyForm)}>انصراف</button>}
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <TextInput label="نام و نام خانوادگی" value={form.name} onChange={(event) => setField("name", event.target.value)} />
          <TextInput label="نام کاربری" dir="ltr" value={form.username} onChange={(event) => setField("username", event.target.value)} />
          <TextInput label="شماره تماس" dir="ltr" value={form.mobile} onChange={(event) => setField("mobile", event.target.value)} />
          <PasswordInput label={form.id ? "رمز عبور جدید (اختیاری)" : "رمز عبور"} dir="ltr" value={form.password} onChange={(event) => setField("password", event.target.value)} />
        </div>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {Object.entries(permissionOptions).map(([key, label]) => (
            <Checkbox key={key} checked={form.permissions.includes(key)} onChange={() => togglePermission(key)} label={label} />
          ))}
        </div>
        <button type="button" onClick={() => void submit()} disabled={saving} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {saving ? <Loader2 size={16} className="animate-spin" /> : form.id ? <Save size={16} /> : <Plus size={16} />}
          {form.id ? "ذخیره تغییرات" : "ایجاد کاربر"}
        </button>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-[#222] dark:bg-[#0f0f0f]">
        <h2 className="mb-3 font-bold">کاربران سامانه</h2>
        {loading ? <Loader2 className="animate-spin text-blue-600" /> : (
          <div className="space-y-2">
            {users.map((user) => (
              <div key={user.id} className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-[#222] sm:flex-row sm:items-center sm:justify-between">
                <div><div className="font-semibold">{user.name}</div><div dir="ltr" className="text-xs text-gray-500">{user.username} · {user.mobile}</div></div>
                <div className="flex gap-2 self-start">
                  <button type="button" onClick={() => setForm({ ...user, id: user.id, password: "", permissions: user.permissions })} className="inline-flex items-center gap-1 rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-600"><Pencil size={14} />ویرایش</button>
                  <button type="button" onClick={() => void removeUser(user)} disabled={deletingId === user.id} className="inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 disabled:opacity-60"><Trash2 size={14} />{deletingId === user.id ? "در حال حذف" : "حذف"}</button>
                </div>
              </div>
            ))}
            {users.length === 0 && <div className="text-sm text-gray-500">هنوز کاربر دیگری تعریف نشده است.</div>}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف کاربر"
        message={deleteTarget ? `کاربر «${deleteTarget.name}» حذف شود؟ این عملیات قابل بازگشت نیست.` : ""}
        confirmText="حذف کاربر"
        loading={deletingId !== null}
        onConfirm={() => void confirmRemoveUser()}
        onCancel={() => {
          if (!deletingId) setDeleteTarget(null);
        }}
      />
    </main>
  );
}
