import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Edit3,
  Eye,
  CirclePlus,
  FolderOpen,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShoppingBag,
  Smartphone,
  Search,
  User,
  Wrench,
} from "lucide-react";
import { toJalaali } from "jalaali-js";
import {
  casesApi,
  contactsApi,
  type Contact,
  type CustomerCase,
  type CustomerPurchase,
  type ServiceRequestItem,
  type SmsLog,
} from "../lib/api-client";
import { useToast } from "../components/ui/ToastProvider";

function toPersianDigits(value: string | number) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatJalaliDate(value?: string | null) {
  if (!value) return "-";

  const datePart = String(value).slice(0, 10);
  const [gy, gm, gd] = datePart.split("-").map(Number);

  if (!gy || !gm || !gd) {
    return value;
  }

  try {
    const jalali = toJalaali(gy, gm, gd);

    return toPersianDigits(`${jalali.jy}/${pad(jalali.jm)}/${pad(jalali.jd)}`);
  } catch {
    return value;
  }
}

function displayValue(value?: string | number | null) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return value;
}

function InfoItem({
  label,
  value,
  icon,
  dir,
}: {
  label: string;
  value?: string | number | null;
  icon?: ReactNode;
  dir?: "rtl" | "ltr";
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
        {icon}
        {label}
      </div>

      <div
        dir={dir}
        className="min-h-5 text-sm font-semibold text-gray-900 dark:text-white"
      >
        {displayValue(value)}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status?: string | null }) {
  const label = status || "-";

  return (
    <span className="inline-flex rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-[#3b82f6]">
      {label}
    </span>
  );
}

export default function ContactDetailsPage() {
  const params = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const contactId = Number(params.id);

  const [customer, setCustomer] = useState<Contact | null>(null);
  const [purchases, setPurchases] = useState<CustomerPurchase[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequestItem[]>(
    [],
  );
  const [smsLogs, setSmsLogs] = useState<SmsLog[]>([]);
  const [cases, setCases] = useState<CustomerCase[]>([]);
  const [caseSearch, setCaseSearch] = useState("");
  const [casesLoading, setCasesLoading] = useState(false);
  const [casesError, setCasesError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDetails = async () => {
      setLoading(true);
      setError("");

      if (!contactId || Number.isNaN(contactId)) {
        const message = "شناسه مشتری معتبر نیست.";

        setError(message);
        toast.error(message);
        setLoading(false);
        return;
      }

      try {
        const response = await contactsApi.show(contactId);

        setCustomer(response.data.customer);
        setPurchases(response.data.purchases || []);
        setServiceRequests(response.data.serviceRequests || []);
        setSmsLogs(response.data.smsLogs || []);
      } catch (err: any) {
        const message = err?.message || "دریافت جزئیات مشتری انجام نشد.";

        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    loadDetails();
  }, [contactId, toast]);

  useEffect(() => {
    if (!contactId || Number.isNaN(contactId)) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCasesLoading(true);
      setCasesError("");

      try {
        const response = await casesApi.list({
          customer_id: contactId,
          search: caseSearch.trim() || undefined,
          limit: 30,
        });

        if (!cancelled) {
          setCases(response.data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setCasesError(
            err instanceof Error
              ? err.message
              : "دریافت پرونده‌های مشتری انجام نشد.",
          );
        }
      } finally {
        if (!cancelled) setCasesLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [contactId, caseSearch]);

  if (loading) {
    return (
      <main className="flex min-h-[400px] items-center justify-center p-4 sm:p-6">
        <Loader2 className="h-7 w-7 animate-spin text-[#3b82f6]" />
      </main>
    );
  }

  if (error || !customer) {
    return (
      <main className="p-4 sm:p-6">
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
          {error || "مشتری یافت نشد."}
        </div>

        <button
          type="button"
          onClick={() => navigate("/contacts")}
          className="mt-4 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-sm font-semibold text-white"
        >
          بازگشت به لیست
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900 dark:text-white">
              جزئیات مشتری
            </h1>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              مشخصات، پرونده‌ها، خریدها، خدمات و پیامک‌های این مشتری
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/contacts/${customer.id}/edit`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2563eb]"
            >
              <Edit3 size={17} />
              ویرایش
            </Link>

            <button
              type="button"
              onClick={() => navigate("/contacts")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
            >
              <ArrowRight size={17} />
              بازگشت
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-[#3b82f6]">
            <User size={22} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {customer.full_name || customer.first_name}
            </h2>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              کد مشتری: {toPersianDigits(customer.id)}
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <InfoItem
            label="نام"
            value={customer.first_name}
            icon={<User size={15} />}
          />

          <InfoItem label="نام خانوادگی" value={customer.last_name} />

          <InfoItem
            label="موبایل"
            value={customer.mobile}
            dir="ltr"
            icon={<Smartphone size={15} />}
          />

          <InfoItem
            label="تلفن ثابت"
            value={customer.phone}
            dir="ltr"
            icon={<Phone size={15} />}
          />

          <InfoItem
            label="ایمیل"
            value={customer.email}
            dir="ltr"
            icon={<Mail size={15} />}
          />

          <InfoItem label="شرکت / عنوان" value={customer.company} />

          <InfoItem label="طریقه آشنایی" value={customer.acquaintance_type} />

          <InfoItem label="کد ملی" value={customer.national_code} dir="ltr" />

          <InfoItem label="کد پستی" value={customer.postal_code} dir="ltr" />

          <InfoItem
            label="نوع خدمات"
            value={
              customer.services && customer.services.length > 0
                ? customer.services.map((service) => service.name).join("، ")
                : customer.service?.name || "-"
            }
          />

          <InfoItem
            label="تاریخ تولد"
            value={formatJalaliDate(customer.birth_date)}
            icon={<CalendarDays size={15} />}
          />

          <InfoItem
            label="تاریخ اولین خدمات"
            value={formatJalaliDate(customer.first_service_date)}
            icon={<CalendarDays size={15} />}
          />

          <InfoItem
            label="آدرس"
            value={customer.address}
            icon={<MapPin size={15} />}
          />

          <InfoItem label="ثبت‌کننده" value={customer.creator?.name || "-"} />
        </div>

        <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
          <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
            توضیحات
          </div>

          <p className="whitespace-pre-line text-sm leading-7 text-gray-800 dark:text-gray-200">
            {customer.description || "-"}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen size={18} className="text-[#3b82f6]" />
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                پرونده‌های مشتری
              </h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                جستجو بر اساس شماره پرونده و اطلاعات مأموریت
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/cases?customer_id=${customer.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-[#222] dark:text-gray-300"
            >
              <FolderOpen size={15} />
              مشاهده همه
            </Link>
            <Link
              to={`/cases/new?customer_id=${customer.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#3b82f6] px-3 py-2 text-xs font-semibold text-white"
            >
              <CirclePlus size={15} />
              پرونده جدید
            </Link>
          </div>
        </div>

        <div className="relative mb-4">
          <Search
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={caseSearch}
            onChange={(event) => setCaseSearch(event.target.value)}
            placeholder="شماره پرونده، نوع مأموریت، خدمت، پزشک..."
            className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm outline-none transition focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white"
          />
        </div>

        {casesLoading ? (
          <div className="flex min-h-28 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#3b82f6]" />
          </div>
        ) : casesError ? (
          <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
            {casesError}
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-500 dark:border-[#222] dark:text-gray-400">
            پرونده‌ای برای این مشتری پیدا نشد.
          </div>
        ) : (
          <div className="space-y-2">
            {cases.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                      پرونده{" "}
                      {item.case_number
                        ? toPersianDigits(item.case_number)
                        : toPersianDigits(item.id)}
                    </span>
                    <span
                      className={
                        item.status === "final"
                          ? "inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400"
                          : "inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-400"
                      }
                    >
                      {item.status === "final" && <Lock size={12} />}
                      {item.status === "final" ? "نهایی" : "موقت"}
                    </span>
                    {item.mission_type && (
                      <span className="rounded-md bg-blue-500/10 px-2 py-1 text-xs font-semibold text-[#3b82f6]">
                        {item.mission_type}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.services.map((service) => (
                      <span
                        key={service.id}
                        className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-gray-600 shadow-sm dark:bg-[#111] dark:text-gray-300"
                      >
                        {service.name}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    تاریخ:{" "}
                    {formatJalaliDate(item.mission_date || item.case_date)}
                  </div>
                </div>

                <Link
                  to={`/cases/${item.id}`}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-[#222] dark:bg-[#111] dark:text-gray-300"
                >
                  <Eye size={15} />
                  جزئیات پرونده
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="mb-4 flex items-center gap-2">
            <ShoppingBag size={18} className="text-[#3b82f6]" />

            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              جزئیات خرید
            </h3>
          </div>

          {purchases.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              خریدی برای این مشتری ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3">
              {purchases.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]"
                >
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">
                    {item.title || `خرید شماره ${toPersianDigits(item.id)}`}
                  </div>

                  <div className="mt-1 text-xs text-gray-500">
                    مبلغ: {item.amount || "-"}
                  </div>

                  <div className="mt-1 text-xs text-gray-500">
                    تاریخ:{" "}
                    {formatJalaliDate(item.purchased_at || item.created_at)}
                  </div>

                  {item.description && (
                    <p className="mt-2 text-xs leading-6 text-gray-600 dark:text-gray-300">
                      {item.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="mb-4 flex items-center gap-2">
            <Wrench size={18} className="text-[#3b82f6]" />

            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              درخواست‌های خدمات
            </h3>
          </div>

          {serviceRequests.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              درخواست خدماتی برای این مشتری ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3">
              {serviceRequests.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]"
                >
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">
                    {item.service?.name ||
                      item.title ||
                      `درخواست ${toPersianDigits(item.id)}`}
                  </div>

                  <div className="mt-2">
                    <StatusBadge status={item.status} />
                  </div>

                  <div className="mt-2 text-xs text-gray-500">
                    تاریخ:{" "}
                    {formatJalaliDate(item.requested_at || item.created_at)}
                  </div>

                  {item.description && (
                    <p className="mt-2 text-xs leading-6 text-gray-600 dark:text-gray-300">
                      {item.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="mb-4 flex items-center gap-2">
            <MessageSquare size={18} className="text-[#3b82f6]" />

            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              پیامک‌ها
            </h3>
          </div>

          {smsLogs.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              پیامکی برای این مشتری ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3">
              {smsLogs.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]"
                >
                  <div className="text-xs text-gray-500" dir="ltr">
                    {item.mobile || customer.mobile}
                  </div>

                  <p className="mt-2 text-sm leading-6 text-gray-800 dark:text-gray-200">
                    {item.message || "-"}
                  </p>

                  <div className="mt-2">
                    <StatusBadge status={item.status} />
                  </div>

                  <div className="mt-2 text-xs text-gray-500">
                    تاریخ: {formatJalaliDate(item.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
