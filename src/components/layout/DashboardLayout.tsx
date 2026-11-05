import { useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import CallProvider from "../calls/CallProvider";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const contentRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    contentRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location.pathname]);

  return (
    <CallProvider>
      <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#0a0a0a]">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-16 shrink-0 items-center border-b border-gray-200 bg-white/80 backdrop-blur-xl dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]/80">
            <Header
              title="سامانه مشتریان"
              onMenuToggle={() => setSidebarOpen((prev) => !prev)}
            />
          </header>

          <main
            key={location.pathname}
            ref={contentRef}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </CallProvider>
  );
}
