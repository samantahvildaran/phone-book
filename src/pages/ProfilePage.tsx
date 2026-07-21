export default function ProfilePage() {
  const rawUser = localStorage.getItem("user_data");
  const user = rawUser ? JSON.parse(rawUser) : null;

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
    </main>
  );
}
