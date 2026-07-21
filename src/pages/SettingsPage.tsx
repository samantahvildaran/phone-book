export default function SettingsPage() {
  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <h1 className="text-base font-bold text-gray-900 dark:text-white">
          تنظیمات
        </h1>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          تنظیمات عمومی دفترچه تلفن در این بخش قرار می‌گیرد.
        </p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="text-sm text-gray-500 dark:text-gray-400">
          فعلاً تنظیماتی برای نمایش وجود ندارد.
        </div>
      </section>
    </main>
  );
}
