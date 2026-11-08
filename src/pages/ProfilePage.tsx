import { useState, type FormEvent } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { authApi } from "../lib/api-client";
import PasswordInput from "../components/ui/PasswordInput";
import { useToast } from "../components/ui/ToastProvider";

export default function ProfilePage() {
  const toast = useToast();
  const rawUser = localStorage.getItem("user_data");
  const user = rawUser ? JSON.parse(rawUser) : null;
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });
  const [saving, setSaving] = useState(false);

  const updatePassword = (key: keyof typeof passwords, value: string) => {
    setPasswords((previous) => ({ ...previous, [key]: value }));
  };

  const submitPasswordChange = async (event: FormEvent) => {
    event.preventDefault();

    if (passwords.new_password.length < 8) {
      toast.error("رمز عبور جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }

    if (passwords.new_password !== passwords.new_password_confirmation) {
      toast.error("تکرار رمز عبور با رمز جدید یکسان نیست.");
      return;
    }

    setSaving(true);
    try {
      const response = await authApi.changePassword(passwords);
      toast.success(response.message);
      setPasswords({
        current_password: "",
        new_password: "",
        new_password_confirmation: "",
      });
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "تغییر رمز عبور انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <h1 className="text-base font-bold text-gray-900 dark:text-white">
          پروفایل من
        </h1>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          اطلاعات حساب کاربری شما
        </p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">نام</div>
            <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {user?.name || "-"}
            </div>
          </div>

          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              نام کاربری
            </div>
            <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {user?.username || "-"}
            </div>
          </div>

          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              موبایل
            </div>
            <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {user?.mobile || "-"}
            </div>
          </div>

          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              ایمیل
            </div>
            <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {user?.email || "-"}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="mb-4 flex items-center gap-2">
          <LockKeyhole size={18} className="text-[#3b82f6]" />
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">تغییر رمز عبور</h2>
        </div>

        <form onSubmit={submitPasswordChange} className="grid gap-4 md:grid-cols-3">
          <PasswordInput
            label="رمز عبور فعلی"
            value={passwords.current_password}
            onChange={(event) => updatePassword("current_password", event.target.value)}
            autoComplete="current-password"
            disabled={saving}
          />
          <PasswordInput
            label="رمز عبور جدید"
            value={passwords.new_password}
            onChange={(event) => updatePassword("new_password", event.target.value)}
            autoComplete="new-password"
            disabled={saving}
          />
          <PasswordInput
            label="تکرار رمز عبور جدید"
            value={passwords.new_password_confirmation}
            onChange={(event) => updatePassword("new_password_confirmation", event.target.value)}
            autoComplete="new-password"
            disabled={saving}
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60 md:col-span-3 md:w-fit"
          >
            {saving && <Loader2 size={17} className="animate-spin" />}
            تغییر رمز عبور
          </button>
        </form>
      </section>
    </main>
  );
}
