import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  List,
  UserPlus,
  BookUser,
  PhoneCall,
  PhoneOff,
  Users,
  Loader2,
  RefreshCw,
  Delete,
  PhoneIncoming,
  MapPin,
  Search,
  X,
  User,
} from "lucide-react";
import {
  contactsApi,
  dashboardApi,
  type Contact,
  type DashboardStats,
} from "../lib/api-client";
import { useCall } from "../components/calls/CallProvider";
import TextInput from "../components/ui/TextInput";
import { useToast } from "../components/ui/ToastProvider";

function StatCard({
  title,
  value,
  icon,
  colorClass,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  colorClass: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">{title}</p>
          <h3 className="mt-3 text-2xl font-extrabold text-gray-900 dark:text-white">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colorClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

const initialStats: DashboardStats = {
  today_calls: 0,
  today_answered: 0,
  today_missed: 0,
  today_inbound: 0,
  today_outbound: 0,
  total_customers: 0,
  today_new_customers: 0,
  today_services: 0,
  pending_services: 0,
  chart: [],
  recent_calls: [],
};

type IncomingCall = {
  phone: string;
  customerName: string;
  customerType: string;
  address: string;
  status?: "ringing" | "connected" | "rejected";
} | null;

function getFullName(contact: Contact) {
  if (contact.full_name?.trim()) return contact.full_name.trim();
  return [contact.first_name, contact.last_name].filter(Boolean).join(" ");
}

function getCustomerTypeLabel(type?: string | null) {
  switch (type) {
    case "gold":
      return "طلایی";
    case "silver":
      return "نقره‌ای";
    case "bronze":
      return "برنزی";
    case "blacklist":
      return "لیست سیاه";
    default:
      return "عادی";
  }
}

function getCustomerTypeClass(type?: string | null) {
  switch (type) {
    case "gold":
      return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
    case "silver":
      return "bg-gray-500/10 text-gray-600 dark:text-gray-300";
    case "bronze":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400";
    case "blacklist":
      return "bg-red-500/10 text-red-600 dark:text-red-400";
    default:
      return "bg-gray-500/10 text-gray-500";
  }
}

function normalizePhone(phone?: string | null) {
  return (
    phone
      ?.replace(/[\u200E\u200F\u202A-\u202E]/g, "")
      .replace(/[^\d+]/g, "")
      .trim() || ""
  );
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;

  const tagName = target.tagName.toLowerCase();
  return (
    target.isContentEditable ||
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select"
  );
}

function DialPad() {
  const { startCall } = useCall();
  const [number, setNumber] = useState("");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const keys = useMemo(
    () => [
      { value: "1", letters: "" },
      { value: "2", letters: "ABC" },
      { value: "3", letters: "DEF" },
      { value: "4", letters: "GHI" },
      { value: "5", letters: "JKL" },
      { value: "6", letters: "MNO" },
      { value: "7", letters: "PQRS" },
      { value: "8", letters: "TUV" },
      { value: "9", letters: "WXYZ" },
      { value: "*", letters: "" },
      { value: "0", letters: "+" },
      { value: "#", letters: "" },
    ],
    [],
  );

  const setPressedAnimation = (key: string) => {
    setActiveKey(key);

    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      setActiveKey((current) => (current === key ? null : current));
    }, 140);
  };

  const appendNumber = (value: string) => {
    setPressedAnimation(value);
    setNumber((prev) => prev + value);
  };

  const removeLastChar = () => {
    setPressedAnimation("backspace");
    setNumber((prev) => prev.slice(0, -1));
  };

  const handleCall = () => {
    setPressedAnimation("call");
    if (!number) return;
    startCall(normalizePhone(number));
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (event.repeat) return;

      const key = event.key;

      if (/^[0-9]$/.test(key)) {
        event.preventDefault();
        appendNumber(key);
        return;
      }

      if (key === "*" || key === "#") {
        event.preventDefault();
        appendNumber(key);
        return;
      }

      if (key === "Backspace" || key === "Delete") {
        event.preventDefault();
        removeLastChar();
        return;
      }

      if (key === "Enter") {
        event.preventDefault();
        handleCall();
      }
    };

    const handleKeyUp = () => {
      if (timeoutRef.current) return;
      setActiveKey(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);

      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [number]);

  return (
    <div className="rounded-[32px] border border-gray-200 bg-[#f5f5f7] p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#111214]">
      <div className="mb-5 border-b border-black/5 pb-4 text-center dark:border-white/5">
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
          شماره‌گیر
        </div>

        <div
          dir="ltr"
          className="mt-2 min-h-[48px] text-[38px] font-light tracking-wide text-gray-900 dark:text-white"
          style={{ unicodeBidi: "isolate" }}
        >
          <span
            dir="ltr"
            className="inline-block w-full text-center font-mono"
            style={{ unicodeBidi: "bidi-override" }}
          >
            {number || "—"}
          </span>
        </div>
      </div>

      <div dir="ltr" style={{ unicodeBidi: "isolate" }}>
        <div className="mx-auto grid w-fit grid-cols-3 gap-x-2 gap-y-3">
          {keys.map((key) => {
            const isActive = activeKey === key.value;

            return (
              <button
                key={key.value}
                type="button"
                onClick={() => appendNumber(key.value)}
                className={[
                  "flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full",
                  "bg-white text-gray-900 shadow-[0_10px_30px_rgba(0,0,0,0.08)]",
                  "transition duration-100 ease-out dark:bg-[#1c1c1e] dark:text-white dark:shadow-none",
                  isActive
                    ? "scale-95 bg-gray-100 shadow-[inset_0_3px_10px_rgba(0,0,0,0.12)] dark:bg-[#2a2a2d]"
                    : "hover:scale-[1.02]",
                ].join(" ")}
              >
                <span className="text-[24px] font-medium leading-none">
                  {key.value}
                </span>
                <span className="mt-1 text-[10px] font-semibold tracking-[0.22em] text-gray-500 dark:text-gray-400">
                  {key.letters}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        dir="ltr"
        className="mt-6 grid grid-cols-3 items-center"
        style={{ unicodeBidi: "isolate" }}
      >
        <div />

        <button
          type="button"
          onClick={handleCall}
          className={[
            "mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full",
            "text-white transition duration-100 ease-out",
            activeKey === "call"
              ? "scale-95 bg-[#28b44c] shadow-[inset_0_4px_12px_rgba(0,0,0,0.18)]"
              : "bg-[#34c759] shadow-[0_16px_32px_rgba(52,199,89,0.35)] hover:brightness-95",
          ].join(" ")}
          title="Call"
        >
          <PhoneCall size={30} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={removeLastChar}
          className={[
            "ml-auto flex h-11 w-11 items-center justify-center rounded-2xl",
            "text-gray-700 transition duration-100 ease-out",
            activeKey === "backspace"
              ? "scale-95 bg-[#d1d5db]"
              : "bg-[#e5e7eb] hover:bg-[#dcdfe4]",
            "dark:text-gray-200",
            activeKey === "backspace"
              ? "dark:bg-[#3a3a3c]"
              : "dark:bg-[#2c2c2e] dark:hover:bg-[#3a3a3c]",
          ].join(" ")}
          title="Delete"
        >
          <Delete size={20} />
        </button>
      </div>
    </div>
  );
}

function ContactsQuickList({
  contacts,
  loading,
  search,
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  onCall,
}: {
  contacts: Contact[];
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onClearSearch: () => void;
  onCall: (contact: Contact) => void;
}) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#3b82f6]/10 text-[#3b82f6]">
          <List size={20} />
        </div>

        <div>
          <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
            لیست مشتریان
          </h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            جستجو و تماس با مشتریان
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <TextInput
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onSearchSubmit();
          }}
          placeholder="جستجو براساس نام یا شماره..."
          rightIcon={<Search size={18} />}
          disabled={loading}
        />

        <button
          type="button"
          onClick={onSearchSubmit}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Search size={16} />
          )}
          جستجو
        </button>

        <button
          type="button"
          onClick={onClearSearch}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
        >
          <X size={16} />
          پاک کردن فیلترها
        </button>
      </div>

      <div className="mt-4 max-h-[320px] overflow-y-auto">
        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#3b82f6]" />
          </div>
        ) : contacts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center text-sm text-gray-500 dark:border-[#222] dark:bg-[#111] dark:text-gray-400">
            مشتری‌ای پیدا نشد.
          </div>
        ) : (
          <div className="space-y-2">
            {contacts.map((contact) => {
              const fullName = getFullName(contact) || "بدون نام";
              const number = contact.mobile || contact.phone || "-";

              return (
                <div
                  key={contact.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50 px-3 py-3 transition hover:border-[#3b82f6]/30 hover:bg-white dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:hover:bg-[#151515]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3b82f6]/10 text-[#3b82f6]">
                        <User size={16} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-gray-900 dark:text-white">
                          {fullName}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span
                            dir="ltr"
                            className="text-xs text-gray-500 dark:text-gray-400"
                          >
                            {number}
                          </span>

                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${getCustomerTypeClass(
                              contact.customer_type,
                            )}`}
                          >
                            {getCustomerTypeLabel(contact.customer_type)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCall(contact)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white transition hover:bg-emerald-600"
                    title="تماس"
                  >
                    <PhoneCall size={18} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function IncomingCallCard({
  incomingCall,
  onAccept,
  onReject,
}: {
  incomingCall: IncomingCall;
  onAccept: () => void;
  onReject: () => void;
}) {
  const [activeAction, setActiveAction] = useState<"accept" | "reject" | null>(
    null,
  );
  const timeoutRef = useRef<number | null>(null);
  const hasCall = !!incomingCall;

  const triggerActionAnimation = (action: "accept" | "reject") => {
    setActiveAction(action);

    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      setActiveAction((current) => (current === action ? null : current));
    }, 140);
  };

  const handleAccept = () => {
    triggerActionAnimation("accept");
    onAccept();
  };

  const handleReject = () => {
    triggerActionAnimation("reject");
    onReject();
  };

  useEffect(() => {
    if (!hasCall) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (event.repeat) return;

      if (event.key === "Enter") {
        event.preventDefault();
        handleAccept();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        handleReject();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);

      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [hasCall, incomingCall]);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
      <div className="mb-5 flex items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <PhoneIncoming size={20} />
        </div>

        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            تماس‌های دریافتی
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            نمایش اطلاعات تماس ورودی به محض دریافت
          </p>
        </div>
      </div>

      {!hasCall ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-6 text-center dark:border-[#222] dark:bg-[#111]">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gray-200 text-gray-500 dark:bg-[#1b1b1b] dark:text-gray-400">
            <PhoneIncoming size={26} />
          </div>

          <h3 className="text-sm font-bold text-gray-800 dark:text-white">
            در حال حاضر تماس ورودی ندارید
          </h3>

          <p className="mt-2 max-w-md text-xs leading-6 text-gray-500 dark:text-gray-400">
            به محض دریافت تماس، شماره تماس، نام مشتری، نوع مشتری و آدرس در این
            بخش نمایش داده می‌شود.
          </p>
        </div>
      ) : (
        <div className="rounded-[28px] border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-inner dark:border-emerald-900/20 dark:from-emerald-950/10 dark:to-[#111]">
          <div className="flex flex-col gap-5">
            <div className="flex-1">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
                {incomingCall.status === "connected"
                  ? "تماس وصل شد"
                  : "تماس ورودی"}
              </div>

              <div className="text-[30px] font-extrabold text-gray-900 dark:text-white">
                <span
                  dir="ltr"
                  className="inline-block w-full text-left font-mono tracking-[0.08em]"
                  style={{ unicodeBidi: "bidi-override" }}
                >
                  {normalizePhone(incomingCall.phone)}
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-white/80 p-4 shadow-sm dark:bg-[#151515]">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    نام مشتری
                  </div>
                  <div className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                    {incomingCall.customerName}
                  </div>
                </div>

                <div className="rounded-2xl bg-white/80 p-4 shadow-sm dark:bg-[#151515]">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    نوع مشتری
                  </div>
                  <div className="mt-1">
                    <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                      {incomingCall.customerType}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-2xl bg-white/80 p-4 shadow-sm dark:bg-[#151515]">
                <div className="flex items-start gap-2">
                  <MapPin
                    size={16}
                    className="mt-0.5 text-gray-500 dark:text-gray-400"
                  />
                  <div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      آدرس
                    </div>
                    <div className="mt-1 text-sm font-medium leading-6 text-gray-800 dark:text-gray-200">
                      {incomingCall.address}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleAccept}
                  className={[
                    "inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white transition duration-100 ease-out",
                    activeAction === "accept"
                      ? "scale-[0.98] bg-emerald-600 shadow-[inset_0_4px_12px_rgba(0,0,0,0.16)]"
                      : "bg-emerald-500 shadow-[0_14px_30px_rgba(16,185,129,0.20)] hover:bg-emerald-600",
                  ].join(" ")}
                  title="وصل کردن"
                >
                  <PhoneCall size={18} />
                  قبول تماس
                </button>

                <button
                  type="button"
                  onClick={handleReject}
                  className={[
                    "inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white transition duration-100 ease-out",
                    activeAction === "reject"
                      ? "scale-[0.98] bg-red-600 shadow-[inset_0_4px_12px_rgba(0,0,0,0.16)]"
                      : "bg-red-500 shadow-[0_14px_30px_rgba(239,68,68,0.18)] hover:bg-red-600",
                  ].join(" ")}
                  title="رد کردن"
                >
                  <PhoneOff size={18} />
                  رد تماس
                </button>
              </div>

              <div className="mt-3 text-center text-xs text-gray-500 dark:text-gray-400">
                <span>Enter = وصل</span>
                <span className="mx-2">|</span>
                <span>Esc = رد تماس</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const toast = useToast();
  const { startCall, incoming, dismissIncoming, acceptIncoming } = useCall();

  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [contactsSearch, setContactsSearch] = useState("");
  const [contactsServerSearch, setContactsServerSearch] = useState("");

  const incomingCall: IncomingCall = incoming
    ? {
        phone: incoming.number,
        customerName: incoming.customer
          ? getFullName(incoming.customer) || "بدون نام"
          : "شماره ناشناس",
        customerType: getCustomerTypeLabel(incoming.customer?.customer_type),
        address: incoming.customer?.address || "آدرسی ثبت نشده است",
        status: "ringing",
      }
    : null;

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await dashboardApi.stats();
      setStats(response.data || initialStats);
    } catch (err: any) {
      setError(err?.message || "خطا در دریافت اطلاعات داشبورد");
    } finally {
      setLoading(false);
    }
  };

  const loadContacts = async () => {
    setContactsLoading(true);

    try {
      const response = await contactsApi.list({
        search: contactsServerSearch,
        page: 1,
        limit: 12,
      });

      setContacts(response.data || []);
    } catch (err: any) {
      toast.error(err?.message || "خطا در دریافت مشتریان");
    } finally {
      setContactsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    loadContacts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contactsServerSearch]);

  const filteredContacts = useMemo(() => {
    const q = contactsSearch.trim().toLowerCase();

    if (!q) return contacts;

    return contacts.filter((item) => {
      const fullName = getFullName(item).toLowerCase();

      return (
        fullName.includes(q) ||
        item.first_name?.toLowerCase().includes(q) ||
        item.last_name?.toLowerCase().includes(q) ||
        item.mobile?.toLowerCase().includes(q) ||
        item.phone?.toLowerCase().includes(q) ||
        item.company?.toLowerCase().includes(q)
      );
    });
  }, [contacts, contactsSearch]);

  const handleContactsSearch = () => {
    setContactsServerSearch(contactsSearch.trim());
  };

  const handleClearContactsSearch = () => {
    setContactsSearch("");
    setContactsServerSearch("");
  };

  const handleCallContact = (contact: Contact) => {
    const number = normalizePhone(contact.mobile || contact.phone);

    if (!number) {
      toast.error("شماره‌ای برای تماس این مشتری ثبت نشده است.");
      return;
    }

    startCall(number, getFullName(contact) || number);
    toast.success(`در حال تماس با ${getFullName(contact) || number}`);
  };

  const handleAcceptCall = () => {
    acceptIncoming();
  };

  const handleRejectCall = () => {
    dismissIncoming();
  };

  return (
    <main className="max-w-[1600px] space-y-5 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="text-lg font-extrabold text-gray-900 dark:text-white">
              داشبورد
            </h1>

            <p className="text-sm text-gray-500 dark:text-gray-400">
              مدیریت تماس‌ها و مشتریان
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
            >
              {loading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <RefreshCw size={17} />
              )}
              به‌روزرسانی
            </button>

            <Link
              to="/contacts"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-700"
            >
              <PhoneCall size={18} />
              مشتریان
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="تماس‌های امروز"
          value={loading ? "..." : stats.today_calls}
          icon={<PhoneCall className="h-5 w-5 text-white" />}
          colorClass="bg-emerald-600"
        />
        <StatCard
          title="پاسخ داده شده"
          value={loading ? "..." : stats.today_answered}
          icon={<PhoneCall className="h-5 w-5 text-white" />}
          colorClass="bg-blue-600"
        />
        <StatCard
          title="تماس از دست رفته"
          value={loading ? "..." : stats.today_missed}
          icon={<PhoneOff className="h-5 w-5 text-white" />}
          colorClass="bg-red-600"
        />
        <StatCard
          title="ورودی / خروجی"
          value={
            loading
              ? "..."
              : `${stats.today_inbound ?? 0} / ${stats.today_outbound ?? 0}`
          }
          icon={<Users className="h-5 w-5 text-white" />}
          colorClass="bg-violet-600"
        />
      </section>

      <ContactsQuickList
        contacts={filteredContacts}
        loading={contactsLoading}
        search={contactsSearch}
        onSearchChange={setContactsSearch}
        onSearchSubmit={handleContactsSearch}
        onClearSearch={handleClearContactsSearch}
        onCall={handleCallContact}
      />

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="grid gap-4 md:grid-cols-3">
          <Link
            to="/contacts"
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-[#3b82f6]/50 hover:shadow-lg hover:shadow-blue-500/10 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#3b82f6]/10 text-[#3b82f6]">
              <List size={22} />
            </div>

            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              لیست مشتریان
            </h2>

            <p className="mt-2 text-xs leading-6 text-gray-500 dark:text-gray-400">
              مشاهده و مدیریت مشتریان
            </p>
          </Link>

          <Link
            to="/contacts/new"
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-[#3b82f6]/50 hover:shadow-lg hover:shadow-blue-500/10 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#3b82f6]/10 text-[#3b82f6]">
              <UserPlus size={22} />
            </div>

            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              افزودن مشتری
            </h2>

            <p className="mt-2 text-xs leading-6 text-gray-500 dark:text-gray-400">
              ثبت مشتری جدید
            </p>
          </Link>

          <Link
            to="/contacts"
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <BookUser size={22} />
            </div>

            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              دفترچه تلفن
            </h2>

            <p className="mt-2 text-xs leading-6 text-gray-500 dark:text-gray-400">
              دسترسی سریع به شماره‌ها و تماس
            </p>
          </Link>

          <div className="md:col-span-3">
            <IncomingCallCard
              incomingCall={incomingCall}
              onAccept={handleAcceptCall}
              onReject={handleRejectCall}
            />
          </div>
        </div>

        <div dir="ltr">
          <DialPad />
        </div>
      </section>
    </main>
  );
}
