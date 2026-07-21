import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Edit3,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShoppingBag,
  Smartphone,
  User,
  Wrench,
} from "lucide-react";
import { toJalaali } from "jalaali-js";
import {
  contactsApi,
  type Contact,
  type CustomerPurchase,
  type ServiceRequestItem,
  type SmsLog,
} from "../lib/api-client";
import { useToast } from "../components/ui/ToastProvider";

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
      return "-";
  }
}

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
              اطلاعات کامل، خریدها، درخواست‌های خدمات و پیامک‌های مشتری.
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

          <InfoItem
            label="نوع مشتری"
            value={getCustomerTypeLabel(customer.customer_type)}
          />

          <InfoItem
            label="تاریخ تولد"
            value={formatJalaliDate(customer.birth_date)}
            icon={<CalendarDays size={15} />}
          />

          <InfoItem
            label="تاریخ اولین خرید"
            value={formatJalaliDate(customer.first_purchase_date)}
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
