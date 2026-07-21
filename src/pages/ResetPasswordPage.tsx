import { Link } from "react-router-dom";

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen bg-gray-50 font-semibold dark:bg-[#0a0a0a]">
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-[420px] rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#111]">
          <div className="mb-6 text-center">
            <h1 className="mb-2 text-xl text-gray-900 dark:text-white">
              بازیابی رمز عبور
            </h1>

            <p className="text-sm text-gray-600 dark:text-gray-400">
              این بخش فعلاً آماده UI است و بعداً به API متصل می‌شود.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 text-right text-sm text-gray-700 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-gray-300">
            برای بازیابی رمز عبور، API مربوطه در مرحله بعد اضافه می‌شود.
          </div>

          <Link
            to="/auth/login"
            className="mt-5 block w-full rounded-2xl border border-[#3b82f6]/30 bg-gradient-to-br from-[#3b82f6] to-[#2563eb] py-3 text-center text-sm text-white shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.01]"
          >
            بازگشت به ورود
          </Link>
        </div>
      </div>
    </main>
  );
}
