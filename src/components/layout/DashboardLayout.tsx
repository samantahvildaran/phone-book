import { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import CallProvider from "../calls/CallProvider";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <CallProvider>
      <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#0a0a0a]">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-16 shrink-0 items-center border-b border-gray-200 bg-white/80 backdrop-blur-xl dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]/80">
            <Header
              title="سامانه مشتریان"
              onMenuToggle={() => setSidebarOpen((prev) => !prev)}
            />
          </header>

          <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
            <Outlet />
          </main>
        </div>
      </div>
    </CallProvider>
  );
}
