import { Fragment, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Popover, Transition } from "@headlessui/react";
import { LogOut, Menu, Loader2, UserRound } from "lucide-react";
import { authApi } from "../../lib/api-client";
import { clearAuthStorage } from "../../lib/utils";

type HeaderProps = {
  onMenuToggle?: () => void;
  title?: string;
};

type UserInfo = {
  name: string;
  mobile: string;
  username: string;
};

export default function Header({
  onMenuToggle,
  title = "سامانه مشتریان",
}: HeaderProps) {
  const navigate = useNavigate();

  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      const token = localStorage.getItem("auth_token");

      if (!token) {
        if (mounted) setLoading(false);
        return;
      }

      const cachedUser = localStorage.getItem("user_data");

      if (cachedUser) {
        try {
          const parsed = JSON.parse(cachedUser);
          setUser({
            name: parsed.name || "",
            mobile: parsed.mobile || "",
            username: parsed.username || "",
          });
        } catch {
          localStorage.removeItem("user_data");
        }
      }

      try {
        const response = await authApi.profile();

        if (response.success && response.data?.user && mounted) {
          const d = response.data.user;

          localStorage.setItem("user_data", JSON.stringify(d));
          localStorage.setItem("user_name", encodeURIComponent(d.name || ""));
          localStorage.setItem("user_mobile", d.mobile || "");
          localStorage.setItem("username", d.username || "");

          setUser({
            name: d.name || "",
            mobile: d.mobile || "",
            username: d.username || "",
          });
        }
      } catch {
        // silent
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await authApi.logout();
    } catch {
      // خروج لوکال انجام شود
    }

    clearAuthStorage();
    navigate("/auth/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex w-full items-center justify-between px-4 sm:px-6">
        <Loader2 className="h-5 w-5 animate-spin text-[#3b82f6]" />
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-2">
        <button
          onClick={onMenuToggle}
          aria-label="باز کردن منو"
          className="rounded-xl p-2 text-gray-600 transition-all hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-[#1e1e1e]/50 lg:hidden"
        >
          <Menu size={18} />
        </button>

        <h1 className="text-[13px] font-semibold text-gray-900 dark:text-white sm:text-[14px]">
          {title}
        </h1>
      </div>

      <Popover className="relative">
        <Popover.Button
          aria-label="پروفایل"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-600 shadow-lg shadow-blue-500/5 ring-1 ring-gray-200 transition-all hover:scale-105 hover:shadow-xl hover:shadow-blue-500/10 hover:ring-[#3b82f6]/50 focus:outline-none dark:bg-[#0f0f0f]/98 dark:text-gray-300 dark:ring-[#1e1e1e]/50"
        >
          <UserRound size={20} />
        </Popover.Button>

        <Transition
          as={Fragment}
          enter="transition duration-150 ease-out"
          enterFrom="opacity-0 translate-y-1 scale-95"
          enterTo="opacity-100 translate-y-0 scale-100"
          leave="transition duration-100 ease-in"
          leaveFrom="opacity-100 translate-y-0 scale-100"
          leaveTo="opacity-0 translate-y-1 scale-95"
        >
          <Popover.Panel className="absolute left-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-gray-200 bg-white/98 shadow-xl shadow-blue-500/10 backdrop-blur-2xl dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]/98">
            <div className="flex items-center justify-start gap-2 p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#3b82f6]/10 text-[#3b82f6]">
                <UserRound size={19} />
              </div>

              <div className="min-w-0 flex-1 text-right">
                <div className="truncate text-[13px] font-extrabold text-gray-900 dark:text-white">
                  {user?.name || "کاربر"}
                </div>
                <div className="truncate text-[11px] text-gray-500 dark:text-gray-500">
                  {user?.mobile || user?.username || ""}
                </div>
              </div>
            </div>

            <div className="h-px bg-gray-200 dark:bg-[#1e1e1e]/50" />

            <div className="py-1 text-[13px]">
              <Link
                to="/profile"
                className="block px-4 py-2 text-right text-gray-900 transition-colors hover:bg-gray-100 dark:text-white dark:hover:bg-[#1e1e1e]/50"
              >
                پروفایل من
              </Link>
            </div>

            <div className="h-px bg-gray-200 dark:bg-[#1e1e1e]/50" />

            <div className="p-2">
              <button
                disabled={loggingOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-[13px] text-red-600 transition-all hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-900/20"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                <span>{loggingOut ? "در حال خروج..." : "خروج از حساب"}</span>
              </button>
            </div>
          </Popover.Panel>
        </Transition>
      </Popover>
    </div>
  );
}
