import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  FolderOpen,
  Loader2,
  Lock,
  Pencil,
  Trash2,
  UserRound,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toJalaali } from "jalaali-js";
import { casesApi, type CustomerCase } from "../../lib/api-client";
import { useToast } from "../../components/ui/ToastProvider";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { useUser } from "../../hooks/useUser";

function toPersianDigits(value: string | number) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatJalaliDate(value?: string | null) {
  if (!value) return "-";
  const [gy, gm, gd] = value.slice(0, 10).split("-").map(Number);
  if (!gy || !gm || !gd) return value;

  try {
    const j = toJalaali(gy, gm, gd);
    return toPersianDigits(`${j.jy}/${pad(j.jm)}/${pad(j.jd)}`);
  } catch {
    return value;
  }
}

function displayValue(value?: string | number | null) {
  if (value === null || value === undefined || value === "") return "-";
  return String(value);
}

function paymentLabel(value?: CustomerCase["payment_method"]) {
  switch (value) {
    case "cash":
      return "نقد";
    case "check":
      return "چک";
    case "card_reader":
      return "کارت‌خوان";
    case "bank_transfer":
      return "واریز";
    case "debt":
      return "بدهکاری";
    default:
      return "-";
  }
}

function genderLabel(value?: CustomerCase["gender"]) {
  if (value === "male") return "مرد";
  if (value === "female") return "زن";
  return "-";
}

function moneyValue(value?: string | number | null) {
  if (value === null || value === undefined || value === "") return "-";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return String(value);
  return `${toPersianDigits(numeric.toLocaleString("en-US"))} تومان`;
}

function InfoItem({
  label,
  value,
  dir,
}: {
  label: string;
  value?: string | number | null;
  dir?: "rtl" | "ltr";
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
      <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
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

function TextBlock({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
      <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
        {label}
      </div>
      <div className="whitespace-pre-line text-sm leading-7 text-gray-800 dark:text-gray-200">
        {value || "-"}
      </div>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-[#3b82f6]">
          {icon}
        </span>
        <h2 className="text-sm font-bold text-gray-900 dark:text-white">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function StatusBadge({ status }: { status: CustomerCase["status"] }) {
  const isFinal = status === "final";

  return (
    <span
      className={
        isFinal
          ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400"
          : "inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-400"
      }
    >
      {isFinal ? <Lock size={14} /> : <FolderOpen size={14} />}
      {isFinal ? "ثبت نهایی" : "ثبت موقت"}
    </span>
  );
}

export default function CaseDetailsPage() {
  const params = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { hasPermission } = useUser();
  const caseId = Number(params.id);

  const [item, setItem] = useState<CustomerCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"finalize" | "delete" | null>(null);
  const [error, setError] = useState("");

  const loadCase = async () => {
    if (!caseId || Number.isNaN(caseId)) {
      setError("شناسه پرونده معتبر نیست.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await casesApi.show(caseId);
      setItem(response.data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "دریافت اطلاعات پرونده انجام نشد.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId]);

  const finalizeCase = () => {
    if (!item || item.status === "final") return;

    setConfirmAction("finalize");
  };

  const deleteCase = () => {
    if (!item || (item.status === "final" && !hasPermission("delete-final-case"))) return;

    setConfirmAction("delete");
  };

  const confirmCaseAction = async () => {
    if (!item || !confirmAction) return;

    const action = confirmAction;

    setActionLoading(true);
    try {
      if (action === "finalize") {
        const response = await casesApi.finalize(item.id);
        setItem(response.data);
        toast.success(response.message);
        if (response.sms_warning) toast.warning(response.sms_warning);
      } else {
        await casesApi.remove(item.id);
        toast.success(
          item.status === "final" ? "پرونده نهایی حذف شد." : "پرونده موقت حذف شد.",
        );
        navigate("/cases", { replace: true });
      }
      setConfirmAction(null);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : action === "finalize"
            ? "ثبت نهایی پرونده انجام نشد."
            : "حذف پرونده انجام نشد.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const confirmTitle = confirmAction === "finalize" ? "ثبت نهایی پرونده" : "حذف پرونده";
  const confirmMessage =
    confirmAction === "finalize"
      ? "ثبت نهایی غیرقابل بازگشت است. پس از آن این پرونده قابل ویرایش یا حذف نخواهد بود. ادامه می‌دهید؟"
      : item?.status === "final"
        ? "پرونده نهایی حذف شود؟ این عملیات قابل بازگشت نیست."
        : "پرونده موقت حذف شود؟ این عملیات قابل بازگشت نیست.";
  const confirmText = confirmAction === "finalize" ? "ثبت نهایی" : "حذف پرونده";
  const confirmVariant = confirmAction === "finalize" ? "warning" : "danger";

  const closeConfirmDialog = () => {
    if (!actionLoading) setConfirmAction(null);
  };

  if (loading) {
    return (
      <main className="flex min-h-[400px] items-center justify-center p-4 sm:p-6">
        <Loader2 className="h-7 w-7 animate-spin text-[#3b82f6]" />
      </main>
    );
  }

  if (error || !item) {
    return (
      <main className="p-4 sm:p-6">
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
          {error || "پرونده یافت نشد."}
        </div>
        <button
          type="button"
          onClick={() => navigate("/cases")}
          className="mt-4 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-sm font-semibold text-white"
        >
          بازگشت به پرونده‌ها
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                پرونده {toPersianDigits(item.case_number || item.id)}
              </h1>
              <StatusBadge status={item.status} />
            </div>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              {item.status === "final"
                ? "این پرونده نهایی شده و از این پس قابل ویرایش یا حذف نیست."
                : "پرونده موقت است و تا قبل از ثبت نهایی قابل ویرایش و حذف خواهد بود."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {item.status === "draft" && (
              <>
                <Link
                  to={`/cases/${item.id}/edit`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-[#2563eb] dark:border-blue-900/50 dark:bg-blue-500/10 dark:text-blue-300"
                >
                  <Pencil size={16} />
                  ویرایش
                </Link>

                <button
                  type="button"
                  onClick={() => void finalizeCase()}
                  disabled={actionLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {actionLoading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Lock size={16} />
                  )}
                  ثبت نهایی
                </button>

                <button
                  type="button"
                  onClick={() => void deleteCase()}
                  disabled={actionLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 disabled:opacity-60 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-400"
                >
                  <Trash2 size={16} />
                  حذف
                </button>
              </>
            )}

            {item.status === "final" && hasPermission("delete-final-case") && (
              <button
                type="button"
                onClick={() => void deleteCase()}
                disabled={actionLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 disabled:opacity-60 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-400"
              >
                <Trash2 size={16} />
                حذف پرونده نهایی
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate("/cases")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 dark:border-[#222] dark:bg-[#111] dark:text-gray-300"
            >
              <ArrowRight size={16} />
              بازگشت
            </button>
          </div>
        </div>
      </section>

      {item.status === "final" && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-6 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/10 dark:text-emerald-300">
          پرونده در{" "}
          {item.finalized_at
            ? new Date(item.finalized_at).toLocaleString("fa-IR")
            : "-"}
          {item.finalizedBy?.name ? ` توسط ${item.finalizedBy.name}` : ""} نهایی
          شده است.
        </div>
      )}

      <Section title="مشتری و خدمات" icon={<UserRound size={18} />}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <InfoItem label="نام مشتری" value={item.customer?.full_name} />
          <InfoItem
            label="شماره همراه"
            value={item.customer?.mobile}
            dir="ltr"
          />
          <InfoItem label="تلفن ثابت" value={item.customer?.phone} dir="ltr" />
          <InfoItem label="کد ملی" value={item.customer?.national_code} dir="ltr" />
          <InfoItem label="کد پستی" value={item.customer?.postal_code} dir="ltr" />
          <InfoItem label="آدرس" value={item.customer?.address} />
        </div>

        <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
          <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
            خدمات مورد نیاز بیمار
          </div>
          <div className="flex flex-wrap gap-2">
            {item.services.length > 0 ? (
              item.services.map((service) => (
                <span
                  key={service.id}
                  className="rounded-lg bg-blue-500/10 px-2.5 py-1.5 text-xs font-semibold text-[#3b82f6]"
                >
                  {service.name}
                </span>
              ))
            ) : (
              <span className="text-sm text-gray-500">-</span>
            )}
          </div>
        </div>
      </Section>

      <Section title="اطلاعات پایه پرونده" icon={<FolderOpen size={18} />}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <InfoItem
            label="شماره پرونده"
            value={toPersianDigits(item.case_number || item.id)}
          />
          <InfoItem label="تاریخ" value={formatJalaliDate(item.case_date)} />
          <InfoItem label="نوع پذیرش" value={item.admission_type} />
          <InfoItem
            label="تاریخ مأموریت"
            value={formatJalaliDate(item.mission_date)}
          />
          <InfoItem label="زمان تماس" value={item.contact_time} dir="ltr" />
          <InfoItem label="زمان اقدام" value={item.action_time} dir="ltr" />
          <InfoItem label="کد اشتراک" value={item.subscription_code} />
          <InfoItem label="تماس‌گیرنده" value={item.caller_name} />
          <InfoItem label="نوع مأموریت" value={item.mission_type} />
          <InfoItem label="شیفت" value={item.shift} />
          <InfoItem label="مسئول پذیرش" value={item.admission_responsible} />
        </div>
      </Section>

      <Section title="اطلاعات مددخواه" icon={<UserRound size={18} />}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <InfoItem label="کد ملی" value={item.national_code} dir="ltr" />
          <InfoItem label="کد پستی" value={item.postal_code} dir="ltr" />
          <InfoItem label="جنسیت" value={genderLabel(item.gender)} />
          <InfoItem
            label="سن"
            value={item.age !== null ? toPersianDigits(item.age) : null}
          />
        </div>
        <div className="mt-3">
          <TextBlock label="آدرس" value={item.address} />
        </div>
        <div className="mt-3">
          <TextBlock label="شرح حال مددخواه" value={item.medical_history} />
        </div>
      </Section>

      <Section title="ماموریت و تیم" icon={<CalendarDays size={18} />}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <InfoItem label="وسیله نقلیه" value={item.vehicle} />
          <InfoItem label="کیلومتر شروع" value={item.start_km} />
          <InfoItem label="کیلومتر پایان" value={item.end_km} />
          <InfoItem label="راننده" value={item.driver_name} />
          <InfoItem label="پزشک" value={item.doctor_name} />
          <InfoItem label="پرستار" value={item.nurse_name} />
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <TextBlock label="گزارش مأموریت" value={item.mission_report} />
          <TextBlock
            label="تجهیزات و مواد مصرفی"
            value={item.equipment_materials}
          />
        </div>
      </Section>

      <Section title="اطلاعات مالی" icon={<CircleDollarSign size={18} />}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <InfoItem label="مبلغ نهایی" value={moneyValue(item.final_amount)} />
          <InfoItem
            label="مبلغ مانده"
            value={moneyValue(item.remaining_amount)}
          />
          <InfoItem label="تخفیف" value={moneyValue(item.discount)} />
          <InfoItem
            label="مبلغ دریافتی"
            value={moneyValue(item.received_amount)}
          />
          <InfoItem
            label="سایر هزینه‌ها"
            value={moneyValue(item.other_costs)}
          />
          <InfoItem label="نوع دریافت" value={item.receipt_type} />
          <InfoItem label="جمع" value={moneyValue(item.total_amount)} />
          <InfoItem
            label="نحوه پرداخت"
            value={paymentLabel(item.payment_method)}
          />
        </div>
      </Section>

      <Section title="پایان مأموریت" icon={<Lock size={18} />}>
        <div className="grid gap-3 md:grid-cols-2">
          <InfoItem
            label="تاریخ پایان مأموریت"
            value={formatJalaliDate(item.mission_end_date)}
          />
          <InfoItem
            label="ساعت پایان مأموریت"
            value={item.mission_end_time}
            dir="ltr"
          />
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <TextBlock
            label="توضیحات و توصیه‌های پزشک"
            value={item.doctor_recommendations}
          />
          <InfoItem
            label="گیرنده حکم پس از پایان مأموریت"
            value={item.receiver_after_mission}
          />
        </div>
      </Section>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmTitle}
        message={confirmMessage}
        confirmText={confirmText}
        variant={confirmVariant}
        loading={actionLoading}
        onConfirm={() => void confirmCaseAction()}
        onCancel={closeConfirmDialog}
      />
    </main>
  );
}
