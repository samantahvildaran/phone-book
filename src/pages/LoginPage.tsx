import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { authApi } from "../lib/api-client";
import { setAuthCookie } from "../lib/utils";
import TextInput from "../components/ui/TextInput";
import Checkbox from "../components/ui/Checkbox";
import { useToast } from "../components/ui/ToastProvider";
import {
  hasErrors,
  required,
  validateFields,
  type ValidationErrors,
} from "../lib/validation";

type LoginFormState = {
  identity: string;
  password: string;
};

const initialForm: LoginFormState = {
  identity: "",
  password: "",
};

const APP_VERSION = "1.0";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [form, setForm] = useState<LoginFormState>(initialForm);
  const [errors, setErrors] = useState<ValidationErrors<LoginFormState>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");

  const isValidMobile = (value: string) => /^09[0-9]{9}$/.test(value);

  const isUsername = (value: string) =>
    /^[a-zA-Z][a-zA-Z0-9._-]{2,}$/.test(value.trim());

  const updateField = <K extends keyof LoginFormState>(
    key: K,
    value: LoginFormState[K],
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
    }));

    setGeneralError("");
  };

  const validateForm = () => {
    const baseErrors = validateFields(form, {
      identity: [required("نام کاربری یا شماره موبایل الزامی است.")],
      password: [required("رمز عبور الزامی است.")],
    });

    const identity = form.identity.trim();

    if (identity && !isValidMobile(identity) && !isUsername(identity)) {
      baseErrors.identity = "نام کاربری یا شماره موبایل معتبر نیست.";
    }

    return baseErrors;
  };

  const getRedirectPath = () => {
    const params = new URLSearchParams(location.search);
    const redirect = params.get("redirect");

    if (!redirect || redirect.startsWith("/auth")) {
      return "/";
    }

    return redirect;
  };

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();

    setGeneralError("");

    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      toast.error("لطفاً اطلاعات ورود را بررسی کنید.");
      return;
    }

    setLoading(true);

    try {
      const data = await authApi.login({
        identity: form.identity.trim(),
        password: form.password,
      });

      if (data.success && data.data) {
        const { token, user } = data.data;

        localStorage.setItem("auth_token", token);
        localStorage.setItem("user_data", JSON.stringify(user));
        localStorage.setItem("remember_me", rememberMe ? "1" : "0");
        localStorage.setItem("user_name", encodeURIComponent(user.name || ""));
        localStorage.setItem("user_mobile", user.mobile || "");
        localStorage.setItem("username", user.username || "");
        localStorage.setItem(
          "user_permission_name",
          user.permission?.name || "",
        );

        setAuthCookie(token, rememberMe ? 30 : 7);

        toast.success("ورود با موفقیت انجام شد.");
        navigate(getRedirectPath(), { replace: true });
      } else {
        const message = data.message || "نام کاربری یا رمز عبور اشتباه است.";

        setGeneralError(message);
        toast.error(message);
      }
    } catch (err: any) {
      const message = err?.message || "خطایی رخ داد. دوباره تلاش کنید.";

      setGeneralError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8fafc] font-semibold dark:bg-[#050505]">
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[58%] md:block">
        <img
          src="/login-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-left opacity-[0.16] dark:opacity-[0.1]"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#f8fafc]/10 via-[#f8fafc]/70 to-[#f8fafc] dark:from-[#050505]/10 dark:via-[#050505]/75 dark:to-[#050505]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_left_center,rgba(59,130,246,0.18),transparent_45%)]" />
      </div>

      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-20 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-[390px] rounded-[28px] border border-white/70 bg-white/78 p-8 shadow-2xl shadow-slate-200/70 backdrop-blur-xl dark:border-white/10 dark:bg-[#111111]/78 dark:shadow-black/40">
          <div className="mb-9 flex flex-col items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 shadow-lg shadow-blue-500/10 ring-1 ring-gray-100 dark:bg-[#1a1a1a] dark:ring-white/10">
              <img
                src="/icon.jpg"
                alt="سامانه ارتباط با مشتریان"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="text-center">
              <h1 className="text-xl leading-8 text-gray-900 dark:text-white">
                سامانه ارتباط با مشتریان
              </h1>
            </div>
          </div>

          <form
            noValidate
            onSubmit={handleLogin}
            className="space-y-4"
            dir="rtl"
          >
            <TextInput
              label="نام کاربری یا شماره موبایل"
              required
              value={form.identity}
              onChange={(event) => updateField("identity", event.target.value)}
              placeholder="نام کاربری یا شماره همراه"
              disabled={loading}
              error={errors.identity}
            />

            <TextInput
              label="رمز عبور"
              required
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={(event) => updateField("password", event.target.value)}
              placeholder="رمز عبور را وارد کنید"
              disabled={loading}
              error={errors.password}
              leftIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="pointer-events-auto rounded-lg p-1 text-gray-400 transition hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-400"
                  aria-label={
                    showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"
                  }
                >
                  {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              }
            />

            <div className="flex items-center justify-between text-xs">
              <div className="w-auto">
                <Checkbox
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  label="مرا به خاطر بسپار"
                  containerClassName="w-auto"
                  className="border-0 bg-transparent p-0 hover:border-transparent dark:bg-transparent"
                />
              </div>

              <button
                type="button"
                onClick={() => navigate("/auth/reset-password")}
                className="text-[#3b82f6] underline transition-colors hover:text-[#2563eb]"
              >
                فراموشی رمز عبور؟
              </button>
            </div>

            {generalError && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-right text-xs text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                {generalError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="relative w-full overflow-hidden rounded-2xl border border-[#3b82f6]/30 bg-gradient-to-br from-[#3b82f6] to-[#2563eb] py-3.5 text-sm text-white shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] hover:border-[#3b82f6] hover:shadow-xl hover:shadow-blue-500/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="relative z-10">
                {loading ? "در حال بررسی..." : "ورود به سامانه"}
              </span>

              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
            </button>
          </form>
        </div>
      </div>

      <footer className="absolute bottom-4 left-0 right-0 z-10 px-4 text-center text-xs font-medium text-gray-500 dark:text-gray-500">
        <span>
          © {new Date().getFullYear()} تمامی حقوق این سامانه متعلق به{" "}
        </span>
        <a
          href="http://zagrosrayan.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#3b82f6] transition-colors hover:text-[#2563eb]"
        >
          زاگرس رایان
        </a>
        <span> است. نسخه {APP_VERSION}</span>
      </footer>
    </main>
  );
}
