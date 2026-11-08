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
  const [passwordErrors, setPasswordErrors] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
    general: "",
  });
  const [saving, setSaving] = useState(false);

  const updatePassword = (key: keyof typeof passwords, value: string) => {
    setPasswords((previous) => ({ ...previous, [key]: value }));
    setPasswordErrors((previous) => ({ ...previous, [key]: "", general: "" }));
  };

  const submitPasswordChange = async (event: FormEvent) => {
    event.preventDefault();

    const errors = {
      current_password: "",
      new_password: "",
      new_password_confirmation: "",
      general: "",
    };

    if (!passwords.current_password.trim()) {
      errors.current_password = "رمز عبور فعلی را وارد کنید.";
    }

    if (passwords.new_password.length < 8) {
      errors.new_password = "رمز عبور جدید باید حداقل ۸ کاراکتر باشد.";
    }

    if (passwords.new_password !== passwords.new_password_confirmation) {
      errors.new_password_confirmation = "تکرار رمز عبور با رمز جدید یکسان نیست.";
    }

    if (passwords.current_password === passwords.new_password && passwords.new_password) {
      errors.new_password = "رمز عبور جدید باید با رمز فعلی متفاوت باشد.";
    }

    setPasswordErrors(errors);

    if (Object.values(errors).some(Boolean)) {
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
      const message = error instanceof Error ? error.message : "تغییر رمز عبور انجام نشد.";

      if (message.includes("فعلی")) {
        setPasswordErrors((previous) => ({ ...previous, current_password: message }));
      } else if (message.includes("تکرار")) {
        setPasswordErrors((previous) => ({ ...previous, new_password_confirmation: message }));
      } else if (message.includes("جدید") || message.includes("کاراکتر")) {
        setPasswordErrors((previous) => ({ ...previous, new_password: message }));
      } else {
        setPasswordErrors((previous) => ({ ...previous, general: message }));
      }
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
            helper="رمزی که اکنون با آن وارد سامانه می‌شوید."
            value={passwords.current_password}
            onChange={(event) => updatePassword("current_password", event.target.value)}
            autoComplete="current-password"
            disabled={saving}
            error={passwordErrors.current_password}
          />
          <PasswordInput
            label="رمز عبور جدید"
            helper="حداقل ۸ کاراکتر وارد کنید."
            value={passwords.new_password}
            onChange={(event) => updatePassword("new_password", event.target.value)}
            autoComplete="new-password"
            disabled={saving}
            error={passwordErrors.new_password}
          />
          <PasswordInput
            label="تکرار رمز عبور جدید"
            helper="رمز جدید را دقیقاً دوباره وارد کنید."
            value={passwords.new_password_confirmation}
            onChange={(event) => updatePassword("new_password_confirmation", event.target.value)}
            autoComplete="new-password"
            disabled={saving}
            error={passwordErrors.new_password_confirmation}
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60 md:col-span-3 md:w-fit"
          >
            {saving && <Loader2 size={17} className="animate-spin" />}
            تغییر رمز عبور
          </button>
          {passwordErrors.general && (
            <div className="text-sm text-red-600 dark:text-red-400 md:col-span-3">
              {passwordErrors.general}
            </div>
          )}
        </form>
      </section>
    </main>
  );
}
