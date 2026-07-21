export default function PermissionsPage() {
  const rawUser = localStorage.getItem("user_data");
  const user = rawUser ? JSON.parse(rawUser) : null;
  const menus: string[] = user?.permission?.menus || [];

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <h1 className="text-base font-bold text-gray-900 dark:text-white">
          سطح دسترسی
        </h1>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          دسترسی‌های فعال حساب شما
        </p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">
          {user?.permission?.name || "بدون عنوان"}
        </div>

        {menus.length === 0 ? (
          <div className="text-sm text-gray-500 dark:text-gray-400">
            هیچ دسترسی ثبت نشده است.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {menus.map((menu) => (
              <span
                key={menu}
                className="rounded-full bg-[#3b82f6]/10 px-3 py-1 text-xs font-semibold text-[#3b82f6]"
              >
                {menu}
              </span>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
