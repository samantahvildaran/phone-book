import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Crown,
  Gem,
  Loader2,
  MessageSquare,
  RefreshCw,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import {
  smsApi,
  type SmsCampaignItem,
  type SmsCampaignTargetGroup,
  type SmsSettingsData,
} from "../lib/api-client";
import Checkbox from "../components/ui/Checkbox";
import Dropdown, { type DropdownOption } from "../components/ui/Dropdown";
import TextInput from "../components/ui/TextInput";
import Textarea from "../components/ui/Textarea";

const defaultSettings: SmsSettingsData = {
  welcome_sms_enabled: false,
  after_call_sms_enabled: false,
  pattern_code: "",
};

const targetGroupOptions: DropdownOption[] = [
  {
    value: "gold",
    label: "مشتریان طلایی",
    description: "ارسال برای مشتریانی با نوع طلایی",
    icon: <Crown size={16} />,
  },
  {
    value: "silver",
    label: "مشتریان نقره‌ای",
    description: "ارسال برای مشتریانی با نوع نقره‌ای",
    icon: <ShieldCheck size={16} />,
  },
  {
    value: "bronze",
    label: "مشتریان برنزی",
    description: "ارسال برای مشتریانی با نوع برنزی",
    icon: <Gem size={16} />,
  },
  {
    value: "new_customers_this_month",
    label: "مشتریان جدید این ماه",
    description: "ارسال برای مشتریانی که در ماه جاری ثبت شده‌اند",
    icon: <Users size={16} />,
  },
  {
    value: "inactive_for_6_months",
    label: "مشتریان بدون خدمت در ۶ ماه گذشته",
    description: "ارسال برای مشتریانی که در ۶ ماه اخیر خدمت نگرفته‌اند",
    icon: <Clock3 size={16} />,
  },
];

function StatusBadge({ status }: { status?: string | null }) {
  const normalized = (status || "").toLowerCase();

  if (
    normalized === "sent" ||
    normalized === "success" ||
    normalized === "completed"
  ) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
        <CheckCircle2 size={14} />
        موفق
      </span>
    );
  }

  if (
    normalized === "pending" ||
    normalized === "queued" ||
    normalized === "processing"
  ) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
        <Clock3 size={14} />
        در انتظار
      </span>
    );
  }

  if (
    normalized === "failed" ||
    normalized === "error" ||
    normalized === "rejected"
  ) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700 dark:bg-red-900/20 dark:text-red-300">
        <XCircle size={14} />
        ناموفق
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700 dark:bg-white/10 dark:text-gray-300">
      <Clock3 size={14} />
      نامشخص
    </span>
  );
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";

  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function targetGroupLabel(value?: string | null) {
  return (
    targetGroupOptions.find((item) => item.value === value)?.label ||
    value ||
    "—"
  );
}

function TargetGroupPreview({
  targetGroup,
}: {
  targetGroup: SmsCampaignTargetGroup;
}) {
  if (targetGroup === "gold") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/30 dark:bg-amber-900/10">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <Crown size={18} />
        </div>
        <div>
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            گروه طلایی
          </div>
          <div className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">
            این پیام برای مشتریان با سطح طلایی ارسال می‌شود.
          </div>
        </div>
      </div>
    );
  }

  if (targetGroup === "silver") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/10">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-500/10 text-slate-600 dark:text-slate-300">
          <ShieldCheck size={18} />
        </div>
        <div>
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            گروه نقره‌ای
          </div>
          <div className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">
            این پیام برای مشتریان با سطح نقره‌ای ارسال می‌شود.
          </div>
        </div>
      </div>
    );
  }

  if (targetGroup === "bronze") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-900/30 dark:bg-orange-900/10">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
          <Gem size={18} />
        </div>
        <div>
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            گروه برنزی
          </div>
          <div className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">
            این پیام برای مشتریان با سطح برنزی ارسال می‌شود.
          </div>
        </div>
      </div>
    );
  }

  if (targetGroup === "new_customers_this_month") {
    return (
      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs leading-6 text-blue-700 dark:border-blue-900/30 dark:bg-blue-900/10 dark:text-blue-300">
        پیام برای مشتریانی ارسال می‌شود که در ماه جاری ثبت شده‌اند.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 text-xs leading-6 text-violet-700 dark:border-violet-900/30 dark:bg-violet-900/10 dark:text-violet-300">
      پیام برای مشتریانی ارسال می‌شود که در ۶ ماه گذشته هیچ خدمتی نگرفته‌اند.
    </div>
  );
}

export default function SmsSettingsPage() {
  const [settings, setSettings] = useState<SmsSettingsData>(defaultSettings);
  const [campaigns, setCampaigns] = useState<SmsCampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [settingsErrors, setSettingsErrors] = useState<{
    pattern_code?: string;
  }>({});

  const [campaignErrors, setCampaignErrors] = useState<{
    target_group?: string;
    message?: string;
  }>({});

  const [campaignForm, setCampaignForm] = useState<{
    target_group: SmsCampaignTargetGroup;
    message: string;
  }>({
    target_group: "gold",
    message: "",
  });

  const selectedTargetGroup = useMemo(
    () =>
      targetGroupOptions.find(
        (item) => item.value === campaignForm.target_group,
      ) || targetGroupOptions[0],
    [campaignForm.target_group],
  );

  const loadPageData = async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const [settingsResponse, campaignsResponse] = await Promise.all([
        smsApi.getSettings(),
        smsApi.campaigns(),
      ]);

      setSettings(settingsResponse.data || defaultSettings);
      setCampaigns(campaignsResponse.data || []);
    } catch (err: any) {
      setError(err?.message || "خطا در دریافت تنظیمات پیامک");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPageData();
  }, []);

  const updateSettingField = (
    field: keyof SmsSettingsData,
    value: boolean | string,
  ) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (field === "pattern_code") {
      setSettingsErrors((prev) => ({
        ...prev,
        pattern_code: undefined,
      }));
    }
  };

  const validateSettings = () => {
    const nextErrors: { pattern_code?: string } = {};

    if ((settings.pattern_code || "").trim().length > 255) {
      nextErrors.pattern_code = "کد پترن نباید بیشتر از ۲۵۵ کاراکتر باشد.";
    }

    setSettingsErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const saveSettings = async () => {
    setError("");
    setSuccessMessage("");

    if (!validateSettings()) return;

    setSavingSettings(true);

    try {
      const response = await smsApi.updateSettings({
        welcome_sms_enabled: settings.welcome_sms_enabled,
        after_call_sms_enabled: settings.after_call_sms_enabled,
        pattern_code: settings.pattern_code,
      });

      setSettings(response.data || settings);
      setSuccessMessage(
        response.message || "تنظیمات پیامک با موفقیت ذخیره شد.",
      );
    } catch (err: any) {
      setError(err?.message || "خطا در ذخیره تنظیمات پیامک");
    } finally {
      setSavingSettings(false);
    }
  };

  const validateCampaign = () => {
    const nextErrors: {
      target_group?: string;
      message?: string;
    } = {};

    if (!campaignForm.target_group) {
      nextErrors.target_group = "گروه هدف را انتخاب کنید.";
    }

    if (!campaignForm.message.trim()) {
      nextErrors.message = "متن پیام را وارد کنید.";
    } else if (campaignForm.message.trim().length > 1000) {
      nextErrors.message = "متن پیام نباید بیشتر از ۱۰۰۰ کاراکتر باشد.";
    }

    setCampaignErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const sendCampaign = async () => {
    setError("");
    setSuccessMessage("");

    if (!validateCampaign()) return;

    setSendingCampaign(true);

    try {
      const response = await smsApi.bulkSend({
        target_group: campaignForm.target_group,
        message: campaignForm.message.trim(),
      });

      setSuccessMessage(response.message || "ارسال گروهی با موفقیت ثبت شد.");
      setCampaignForm((prev) => ({
        ...prev,
        message: "",
      }));
      setCampaignErrors({});

      const campaignsResponse = await smsApi.campaigns();
      setCampaigns(campaignsResponse.data || []);
    } catch (err: any) {
      setError(err?.message || "خطا در ثبت ارسال گروهی");
    } finally {
      setSendingCampaign(false);
    }
  };

  return (
    <main className="max-w-[1700px] space-y-5 p-4 sm:p-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3b82f6]/10 text-[#3b82f6]">
              <MessageSquare size={24} />
            </div>

            <div>
              <h1 className="text-lg font-extrabold text-gray-900 dark:text-white">
                تنظیمات پیام کوتاه
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                مدیریت پیامک خوش‌آمدگویی، اطلاع‌رسانی پس از تماس، کد پترن و
                ارسال گروهی پیامک
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadPageData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <RefreshCw size={17} />
            )}
            بروزرسانی
          </button>
        </div>
      </section>

      {error && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </section>
      )}

      {successMessage && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300">
          {successMessage}
        </section>
      )}

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Settings2 size={22} />
              </div>

              <div>
                <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
                  تنظیمات پیامک‌های خودکار
                </h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  فعال یا غیرفعال‌سازی ارسال خودکار و ویرایش کد پترن
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Checkbox
                name="welcome_sms_enabled"
                checked={settings.welcome_sms_enabled}
                onChange={(event) =>
                  updateSettingField(
                    "welcome_sms_enabled",
                    event.target.checked,
                  )
                }
                label="پیام کوتاه خوش‌آمدگویی"
                description="ارسال خودکار پیامک خوش‌آمدگویی هنگام ثبت مشتری جدید"
              />

              <Checkbox
                name="after_call_sms_enabled"
                checked={settings.after_call_sms_enabled}
                onChange={(event) =>
                  updateSettingField(
                    "after_call_sms_enabled",
                    event.target.checked,
                  )
                }
                label="پیامک اطلاع‌رسانی پس از تماس"
                description="ارسال خودکار پیامک اطلاع‌رسانی بعد از پایان تماس"
              />

              <TextInput
                name="pattern_code"
                label="کد پترن"
                value={settings.pattern_code || ""}
                onChange={(event) =>
                  updateSettingField("pattern_code", event.target.value)
                }
                error={settingsErrors.pattern_code}
                placeholder="مثلاً: pattern_12345"
                helper="اگر کد پترن سامانه پیامک تغییر کرد، اینجا مقدار جدید را وارد کنید."
                rightIcon={<MessageSquare size={18} />}
              />

              <button
                type="button"
                onClick={saveSettings}
                disabled={savingSettings || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingSettings ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Save size={18} />
                )}
                ذخیره تنظیمات
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
                <Users size={22} />
              </div>

              <div>
                <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
                  ارسال گروهی پیامک
                </h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  انتخاب گروه هدف و ارسال پیام برای دسته مشخصی از مشتریان
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Dropdown
                label="لیست ارسال"
                value={campaignForm.target_group}
                options={targetGroupOptions}
                onChange={(value) => {
                  setCampaignForm((prev) => ({
                    ...prev,
                    target_group: value as SmsCampaignTargetGroup,
                  }));

                  setCampaignErrors((prev) => ({
                    ...prev,
                    target_group: undefined,
                  }));
                }}
                error={campaignErrors.target_group}
                helper={selectedTargetGroup.description}
                placeholder="گروه هدف را انتخاب کنید"
                searchable
                required
              />

              <TargetGroupPreview targetGroup={campaignForm.target_group} />

              <Textarea
                name="campaign_message"
                label="متن پیام"
                value={campaignForm.message}
                onChange={(event) => {
                  setCampaignForm((prev) => ({
                    ...prev,
                    message: event.target.value,
                  }));

                  setCampaignErrors((prev) => ({
                    ...prev,
                    message: undefined,
                  }));
                }}
                error={campaignErrors.message}
                placeholder="متن پیامک گروهی را اینجا وارد کنید..."
                helper={`تعداد کاراکتر: ${campaignForm.message.length} / 1000`}
                rows={5}
                required
              />

              <button
                type="button"
                onClick={sendCampaign}
                disabled={sendingCampaign || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sendingCampaign ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
                ارسال پیامک
              </button>
            </div>
          </section>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#3b82f6]/10 text-[#3b82f6]">
            <MessageSquare size={22} />
          </div>

          <div>
            <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
              لیست ارسال‌های انجام‌شده
            </h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              تاریخچه ارسال‌های گروهی و وضعیت هر ارسال
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-12 text-center text-sm text-gray-500 dark:border-[#1e1e1e] dark:bg-[#111] dark:text-gray-400">
            هنوز ارسال گروهی ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-2">
              <thead>
                <tr className="text-right text-xs font-bold text-gray-500 dark:text-gray-400">
                  <th className="px-3 py-2">گروه هدف</th>
                  <th className="px-3 py-2">متن پیام</th>
                  <th className="px-3 py-2">تعداد کل</th>
                  <th className="px-3 py-2">موفق</th>
                  <th className="px-3 py-2">ناموفق</th>
                  <th className="px-3 py-2">وضعیت</th>
                  <th className="px-3 py-2">تاریخ</th>
                </tr>
              </thead>

              <tbody>
                {campaigns.map((item) => (
                  <tr
                    key={item.id}
                    className="rounded-2xl bg-gray-50 text-sm text-gray-700 dark:bg-[#111] dark:text-gray-300"
                  >
                    <td className="rounded-r-2xl px-3 py-3 font-bold text-gray-900 dark:text-white">
                      {targetGroupLabel(item.target_group)}
                    </td>

                    <td className="max-w-[520px] px-3 py-3">
                      <div className="line-clamp-2">{item.message || "—"}</div>
                    </td>

                    <td className="px-3 py-3">
                      {item.total_recipients ?? "—"}
                    </td>

                    <td className="px-3 py-3">{item.sent_count ?? "—"}</td>

                    <td className="px-3 py-3">{item.failed_count ?? "—"}</td>

                    <td className="px-3 py-3">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="rounded-l-2xl px-3 py-3">
                      {formatDateTime(item.sent_at || item.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
