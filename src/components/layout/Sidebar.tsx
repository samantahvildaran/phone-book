import { useEffect, useMemo, useState, type ComponentType } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  X,
  HomeIcon,
  UserRoundPlus,
  ContactRound,
  Users,
  Settings,
  SlidersHorizontal,
  Loader2,
  LayoutDashboard,
  BriefcaseBusiness,
  Wrench,
  ClipboardList,
  CalendarCheck,
  CalendarRange,
  CalendarDays,
  CirclePlus,
  FolderOpen,
  MessageSquare,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { useUser } from "../../hooks/useUser";

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

type NavIcon = ComponentType<{
  size?: number;
  className?: string;
}>;

type MatchMode = "exact" | "custom";

type NavLeaf = {
  label: string;
  href: string;
  icon: NavIcon;
  menuId: string;
  matchMode?: MatchMode;
  isActive?: (pathname: string) => boolean;
};

type Category = {
  id: string;
  label: string;
  icon: NavIcon;
  menuId: string;
  routeMatcher?: (pathname: string) => boolean;
  items: NavLeaf[];
};

const BRAND_COLOR = "#3b82f6";

const allCategories: Category[] = [
  {
    id: "dashboard",
    label: "اصلی",
    icon: LayoutDashboard,
    menuId: "dashboard",
    routeMatcher: (pathname) =>
      pathname === "/" || pathname.startsWith("/calls/"),
    items: [
      {
        label: "داشبورد",
        href: "/",
        icon: HomeIcon,
        menuId: "dashboard",
        matchMode: "exact",
      },
      {
        label: "تماس‌های امروز",
        href: "/calls/today",
        icon: CalendarCheck,
        menuId: "dashboard",
        matchMode: "exact",
      },
      {
        label: "تماس‌های دیروز",
        href: "/calls/yesterday",
        icon: CalendarDays,
        menuId: "dashboard",
        matchMode: "exact",
      },
      {
        label: "تماس‌های هفته",
        href: "/calls/week",
        icon: CalendarRange,
        menuId: "dashboard",
        matchMode: "exact",
      },
    ],
  },
  {
    id: "customers",
    label: "مشتریان",
    icon: Users,
    menuId: "customers",
    routeMatcher: (pathname) => pathname.startsWith("/contacts"),
    items: [
      {
        label: "لیست مشتریان",
        href: "/contacts",
        icon: ContactRound,
        menuId: "customers",
        matchMode: "custom",
        isActive: (pathname) => {
          if (pathname === "/contacts") return true;
          if (pathname === "/contacts/new") return false;
          if (/^\/contacts\/\d+$/.test(pathname)) return true;
          if (/^\/contacts\/\d+\/edit$/.test(pathname)) return true;
          return false;
        },
      },
      {
        label: "افزودن مشتری",
        href: "/contacts/new",
        icon: UserRoundPlus,
        menuId: "customers",
        matchMode: "exact",
      },
    ],
  },
  {
    id: "cases",
    label: "پرونده‌ها",
    icon: FolderOpen,
    // پرونده‌ها فعلاً از همان دسترسی مشتریان استفاده می‌کنند تا نیاز به تغییر PermissionSeeder نباشد.
    menuId: "customers",
    routeMatcher: (pathname) => pathname.startsWith("/cases"),
    items: [
      {
        label: "لیست پرونده‌ها",
        href: "/cases",
        icon: ClipboardList,
        menuId: "customers",
        matchMode: "custom",
        isActive: (pathname) => {
          if (pathname === "/cases") return true;
          if (pathname === "/cases/new") return false;
          if (/^\/cases\/\d+$/.test(pathname)) return true;
          if (/^\/cases\/\d+\/edit$/.test(pathname)) return true;
          return false;
        },
      },
      {
        label: "افزودن پرونده",
        href: "/cases/new",
        icon: CirclePlus,
        menuId: "customers",
        matchMode: "exact",
      },
    ],
  },
  {
    id: "services",
    label: "مدیریت خدمات",
    icon: BriefcaseBusiness,
    menuId: "services",
    routeMatcher: (pathname) => pathname.startsWith("/services"),
    items: [
      {
        label: "لیست خدمات",
        href: "/services",
        icon: Wrench,
        menuId: "services",
        matchMode: "custom",
        isActive: (pathname) => {
          if (pathname === "/services") return true;
          if (pathname === "/services/new") return false;
          if (/^\/services\/\d+\/edit$/.test(pathname)) return true;
          return false;
        },
      },
      {
        label: "افزودن خدمت",
        href: "/services/new",
        icon: CirclePlus,
        menuId: "services",
        matchMode: "exact",
      },
    ],
  },
  {
    id: "personnel",
    label: "پرسنل",
    icon: Users,
    menuId: "personnel",
    routeMatcher: (pathname) => pathname.startsWith("/personnel"),
    items: [
      {
        label: "افزودن پرسنل",
        href: "/personnel",
        icon: UserRoundPlus,
        menuId: "personnel",
        matchMode: "exact",
      },
    ],
  },
  {
    id: "service-requests",
    label: "درخواست خدمات",
    icon: ClipboardList,
    menuId: "service-requests",
    routeMatcher: (pathname) => pathname.startsWith("/service-requests"),
    items: [
      {
        label: "خدمات امروز",
        href: "/service-requests/today",
        icon: CalendarCheck,
        menuId: "service-requests",
        matchMode: "exact",
      },
      {
        label: "خدمات این هفته",
        href: "/service-requests/week",
        icon: CalendarRange,
        menuId: "service-requests",
        matchMode: "exact",
      },
      {
        label: "خدمات این ماه",
        href: "/service-requests/month",
        icon: CalendarDays,
        menuId: "service-requests",
        matchMode: "exact",
      },
    ],
  },
  {
    id: "settings",
    label: "تنظیمات",
    icon: Settings,
    menuId: "settings",
    routeMatcher: (pathname) => pathname.startsWith("/settings") || pathname.startsWith("/sms/"),
    items: [
      {
        label: "تنظیمات پیامک",
        href: "/settings",
        icon: SlidersHorizontal,
        menuId: "settings",
        matchMode: "exact",
      },
      {
        label: "گزارش پیامک‌ها و خطاهای API",
        href: "/sms/logs",
        icon: MessageSquare,
        menuId: "settings",
        matchMode: "exact",
      },
      {
        label: "تعریف کاربران و دسترسی‌ها",
        href: "/settings/users",
        icon: Users,
        menuId: "manage-users",
        matchMode: "exact",
      },
    ],
  },
];

function isLeafActive(pathname: string, item: NavLeaf) {
  if (item.matchMode === "custom" && item.isActive) {
    return item.isActive(pathname);
  }

  return pathname === item.href;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const location = useLocation();
  const pathname = location.pathname;

  const { hasPermission, loading } = useUser();

  const [activeCategory, setActiveCategory] = useState<string>("dashboard");
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    return allCategories
      .filter((category) => hasPermission(category.menuId))
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => hasPermission(item.menuId)),
      }))
      .filter((category) => category.items.length > 0);
  }, [hasPermission]);

  useEffect(() => {
    if (categories.length === 0) return;

    const matchedCategory = categories.find((category) =>
      category.routeMatcher?.(pathname),
    );

    if (matchedCategory) {
      setActiveCategory((prev) =>
        prev === matchedCategory.id ? prev : matchedCategory.id,
      );
      return;
    }

    setActiveCategory((prev) => {
      const exists = categories.some((category) => category.id === prev);
      return exists ? prev : categories[0].id;
    });
  }, [pathname, categories]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const currentCategory =
    categories.find((category) => category.id === activeCategory) ||
    categories[0];

  const NavLeafItem = ({
    href,
    label,
    icon: Icon,
    item,
  }: {
    href: string;
    label: string;
    icon: NavIcon;
    item: NavLeaf;
  }) => {
    const active = isLeafActive(pathname, item);

    return (
      <Link
        to={href}
        onClick={onClose}
        className={cn(
          "group flex items-center justify-between rounded-xl px-3 py-2.5 font-medium transition-all duration-200",
          active
            ? "bg-[#3b82f6]/10 text-[#3b82f6]"
            : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#1e1e1e]/50",
        )}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
              active
                ? "bg-[#3b82f6] text-white"
                : "bg-white text-gray-500 dark:bg-[#0a0a0a] dark:text-gray-400",
            )}
          >
            <Icon size={18} />
          </span>

          <span className="text-[13px]">{label}</span>
        </div>
      </Link>
    );
  };

  const BrandLogo = ({ clickable = true }: { clickable?: boolean }) => {
    const content = (
      <div
        className="mb-8 flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-gray-100 dark:bg-[#1a1a1a] dark:ring-white/10"
        style={{
          boxShadow: `0 8px 20px -8px ${BRAND_COLOR}99`,
        }}
      >
        <img
          src="/icon.jpg"
          alt="سامانه ارتباط با مشتریان"
          className="h-full w-full object-contain"
        />
      </div>
    );

    if (!clickable) return content;

    return (
      <Link to="/" onClick={onClose}>
        {content}
      </Link>
    );
  };

  if (loading) {
    return (
      <div
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full shrink-0 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex h-full w-[72px] flex-col items-center border-l border-gray-200 bg-white py-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <BrandLogo clickable={false} />
        </div>

        <aside className="flex h-full w-64 items-center justify-center border-l border-gray-200 bg-gray-50/80 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]/80">
          <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
        </aside>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <>
        {open && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
            onClick={onClose}
          />
        )}

        <div
          className={cn(
            "fixed right-0 top-0 z-50 flex h-full shrink-0 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
            open ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex h-full w-[72px] flex-col items-center border-l border-gray-200 bg-white py-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
            <BrandLogo />
          </div>

          <aside className="flex h-full w-64 flex-col border-l border-gray-200 bg-gray-50/80 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]/80">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-5 dark:border-[#1e1e1e]/50">
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                دسترسی محدود
              </h1>

              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 dark:hover:bg-[#1e1e1e] lg:hidden"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              شما به هیچ منویی دسترسی ندارید.
            </div>
          </aside>
        </div>
      </>
    );
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
          onClick={onClose}
        />
      )}

      <div
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full shrink-0 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex h-full w-[72px] flex-col items-center border-l border-gray-200 bg-white py-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <BrandLogo />

          <div className="flex flex-1 flex-col items-center gap-2">
            {categories.map((category) => {
              const Icon = category.icon;
              const isActive = currentCategory?.id === category.id;
              const isHovered = hoveredCategory === category.id;

              return (
                <div
                  key={category.id}
                  className="relative"
                  onMouseEnter={() => setHoveredCategory(category.id)}
                  onMouseLeave={() => setHoveredCategory(null)}
                >
                  <button
                    type="button"
                    onClick={() => setActiveCategory(category.id)}
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200",
                      isActive
                        ? "text-white shadow-lg"
                        : "text-gray-400 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-[#1e1e1e]",
                    )}
                    style={
                      isActive
                        ? {
                            backgroundColor: BRAND_COLOR,
                            boxShadow: `0 8px 20px -8px ${BRAND_COLOR}99`,
                          }
                        : undefined
                    }
                  >
                    <Icon size={22} />
                  </button>

                  <div
                    className={cn(
                      "pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 transition-all duration-200",
                      isHovered
                        ? "translate-x-0 opacity-100"
                        : "translate-x-2 opacity-0",
                    )}
                  >
                    <div className="relative">
                      <div className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-gray-900 dark:bg-gray-700" />

                      <div className="relative flex items-center gap-2 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-2 shadow-xl dark:bg-gray-700">
                        <Icon size={16} className="text-[#3b82f6]" />
                        <span className="text-sm font-medium text-white">
                          {category.label}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="flex h-full w-64 flex-col border-l border-gray-200 bg-gray-50/80 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]/80">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-5 dark:border-[#1e1e1e]/50">
            <div className="flex items-center gap-3">
              {currentCategory && (
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: `${BRAND_COLOR}15`,
                    color: BRAND_COLOR,
                  }}
                >
                  <currentCategory.icon size={20} />
                </span>
              )}

              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                {currentCategory?.label || "منو"}
              </h1>
            </div>

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 dark:hover:bg-[#1e1e1e] lg:hidden"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="flex-1 overflow-visible px-3 py-4">
            <div className="space-y-1">
              {currentCategory?.items.map((item) => (
                <NavLeafItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  item={item}
                />
              ))}
            </div>
          </nav>
        </aside>
      </div>
    </>
  );
}
