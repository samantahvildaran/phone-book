import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Braces,
  Clock3,
  Crown,
  Gem,
  GripVertical,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  Users,
  XCircle,
  X,
  AlertTriangle,
  Wifi,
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
import PasswordInput from "../components/ui/PasswordInput";
import Textarea from "../components/ui/Textarea";

const defaultSettings: SmsSettingsData = {
  sms_enabled: false,
  sms_mode: "direct",
  welcome_sms_enabled: false,
  welcome_sms_template: "",
  direct_welcome_sms_template: "",
  after_call_sms_enabled: false,
  after_call_sms_template: "",
  direct_after_call_sms_template: "",
  api_base_url: "https://smsapi.1b1.ir",
  api_username: "",
  api_token: "",
  api_password: "",
  has_api_password: false,
  has_api_token: false,
  api_timeout: 15,
  source_address_mode: "default",
  source_address: "",
  public_source_address: "",
  dedicated_source_address: "",
  welcome_pattern_code: "",
  welcome_pattern_variables: "",
  after_call_pattern_code: "",
  after_call_pattern_variables: "",
  manual_pattern_code: "",
  manual_pattern_variables: "message",
  campaign_pattern_code: "",
  campaign_pattern_variables: "message",
};

const welcomeVariables = [
  { token: "{name}", title: "نام کامل", example: "علی رضایی" },
  { token: "{first_name}", title: "نام", example: "علی" },
  { token: "{last_name}", title: "نام خانوادگی", example: "رضایی" },
  { token: "{mobile}", title: "موبایل", example: "09123456789" },
  { token: "{phone}", title: "تلفن ثابت", example: "02112345678" },
  { token: "{company}", title: "شرکت", example: "شرکت نمونه" },
  { token: "{gender}", title: "جنسیت", example: "خانم" },
];

const afterCallVariables = [
  ...welcomeVariables,
  { token: "{services}", title: "خدمات پرونده", example: "ویزیت، تزریقات" },
  { token: "{service_names}", title: "نام خدمات", example: "ویزیت، تزریقات" },
  { token: "{service_count}", title: "تعداد خدمات", example: "۲" },
  { token: "{personnel_name}", title: "نام پرسنل", example: "مریم احمدی" },
  { token: "{personnel_phone}", title: "شماره پرسنل", example: "۰۹۱۲۱۲۳۴۵۶۷" },
  { token: "{case_number}", title: "شماره پرونده", example: "۱۰۰۰۰۲۵" },
  { token: "{case_date}", title: "تاریخ پرونده", example: "۱۴۰۵/۰۸/۱۲" },
  { token: "{admission_type}", title: "نوع پذیرش", example: "حضوری" },
  { token: "{mission_date}", title: "تاریخ مأموریت", example: "۱۴۰۵/۰۸/۱۲" },
  { token: "{contact_time}", title: "ساعت تماس", example: "۱۴:۳۰" },
  { token: "{action_time}", title: "ساعت اقدام", example: "۱۵:۰۰" },
  { token: "{subscription_code}", title: "کد اشتراک", example: "A-102" },
  { token: "{caller_name}", title: "نام تماس‌گیرنده", example: "علی رضایی" },
  { token: "{mission_type}", title: "نوع مأموریت", example: "اعزام" },
  { token: "{shift}", title: "شیفت", example: "صبح" },
  { token: "{admission_responsible}", title: "مسئول پذیرش", example: "مریم احمدی" },
  { token: "{national_code}", title: "کد ملی", example: "۰۰۱۲۳۴۵۶۷۸" },
  { token: "{postal_code}", title: "کد پستی", example: "۱۲۳۴۵۶۷۸۹۰" },
  { token: "{address}", title: "آدرس", example: "تهران" },
  { token: "{age}", title: "سن", example: "۳۴" },
  { token: "{medical_history}", title: "سابقه پزشکی", example: "—" },
  { token: "{vehicle}", title: "خودرو", example: "آمبولانس ۱" },
  { token: "{start_km}", title: "کیلومتر شروع", example: "۱۲۳۴" },
  { token: "{end_km}", title: "کیلومتر پایان", example: "۱۲۵۰" },
  { token: "{driver_name}", title: "نام راننده", example: "حسین محمدی" },
  { token: "{doctor_name}", title: "نام پزشک", example: "دکتر کریمی" },
  { token: "{nurse_name}", title: "نام پرستار", example: "سارا احمدی" },
  { token: "{mission_report}", title: "گزارش مأموریت", example: "انجام شد" },
  { token: "{equipment_materials}", title: "تجهیزات و مواد", example: "—" },
  { token: "{final_amount}", title: "مبلغ نهایی", example: "۱٬۲۰۰٬۰۰۰" },
  { token: "{remaining_amount}", title: "مبلغ مانده", example: "۲۰۰٬۰۰۰" },
  { token: "{discount}", title: "تخفیف", example: "۱۰۰٬۰۰۰" },
  { token: "{received_amount}", title: "مبلغ دریافتی", example: "۱٬۰۰۰٬۰۰۰" },
  { token: "{other_costs}", title: "سایر هزینه‌ها", example: "۰" },
  { token: "{receipt_type}", title: "نوع رسید", example: "رسمی" },
  { token: "{total_amount}", title: "مبلغ کل", example: "۱٬۲۰۰٬۰۰۰" },
  { token: "{payment_method}", title: "روش پرداخت", example: "کارت‌خوان" },
  { token: "{mission_end_time}", title: "ساعت پایان مأموریت", example: "۱۷:۳۰" },
  { token: "{mission_end_date}", title: "تاریخ پایان مأموریت", example: "۱۴۰۵/۰۸/۱۲" },
  { token: "{doctor_recommendations}", title: "توصیه پزشک", example: "استراحت" },
  { token: "{receiver_after_mission}", title: "تحویل‌گیرنده", example: "علی رضایی" },
  { token: "{finalized_at}", title: "زمان ثبت نهایی", example: "۱۴۰۵/۰۸/۱۲ ۱۷:۴۵" },
  { token: "{call_number}", title: "شماره موبایل (قدیمی)", example: "09123456789" },
  { token: "{call_date}", title: "تاریخ (قدیمی)", example: "۱۴۰۵/۰۸/۱۲" },
  { token: "{call_time}", title: "ساعت (قدیمی)", example: "۱۴:۳۰" },
  { token: "{call_duration}", title: "مدت تماس (قدیمی)", example: "—" },
  { token: "{call_type}", title: "نوع تماس (قدیمی)", example: "—" },
  { token: "{call_status}", title: "وضعیت تماس (قدیمی)", example: "—" },
  { token: "{extension}", title: "داخلی (قدیمی)", example: "—" },
];

const parsePatternVariables = (value: string | null | undefined, variables: { token: string }[]) => {
  const allowed = new Set(variables.map(({ token }) => token.replace(/[{}]/g, "")));
  const ordered: string[] = [];

  for (const name of (value || "").split(",")) {
    const normalized = name.trim().replace(/[{}]/g, "").toLowerCase();
    if (normalized && allowed.has(normalized) && !ordered.includes(normalized)) {
      ordered.push(normalized);
    }
  }

  return ordered;
};

function PatternVariablePicker({
  value,
  variables,
  onChange,
}: {
  value: string;
  variables: { token: string; title: string; example: string }[];
  onChange: (value: string) => void;
}) {
  const selected = parsePatternVariables(value, variables);
  const [dragged, setDragged] = useState<string | null>(null);

  const update = (next: string[]) => onChange(next.join(","));
  const add = (name: string) => update([...selected, name]);
  const remove = (name: string) => update(selected.filter((item) => item !== name));
  const move = (source: string, target: string) => {
    if (source === target) return;
    const next = [...selected];
    const sourceIndex = next.indexOf(source);
    const targetIndex = next.indexOf(target);
    if (sourceIndex < 0 || targetIndex < 0) return;
    next.splice(sourceIndex, 1);
    next.splice(next.indexOf(target), 0, source);
    update(next);
  };

  return (
    <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/40 dark:bg-blue-900/10">
      <div>
        <div className="text-xs font-bold text-blue-900 dark:text-blue-200">ترتیب متغیرهای پترن</div>
        <p className="mt-1 text-[11px] leading-6 text-blue-700 dark:text-blue-300">
          متن پیام داخل پنل 1b1 مدیریت می‌شود. متغیرها را با کشیدن جابه‌جا کنید؛ همین ترتیب به‌صورت خودکار با کاما برای API ارسال می‌شود.
        </p>
      </div>

      <div className="space-y-2">
        {selected.length === 0 ? (
          <div className="rounded-lg border border-dashed border-blue-300 px-3 py-3 text-xs text-blue-700 dark:border-blue-800 dark:text-blue-300">
            هنوز متغیری انتخاب نشده است.
          </div>
        ) : selected.map((name, index) => {
          const item = variables.find(({ token }) => token.replace(/[{}]/g, "") === name);
          if (!item) return null;
          return (
            <div
              key={name}
              draggable
              onDragStart={(event) => {
                setDragged(name);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", name);
              }}
              onDragEnd={() => setDragged(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const source = dragged || event.dataTransfer.getData("text/plain");
                if (source) move(source, name);
                setDragged(null);
              }}
              className={`flex items-center gap-2 rounded-lg border bg-white px-3 py-2.5 shadow-sm transition dark:bg-[#111] ${
                dragged === name ? "border-blue-400 opacity-60" : "border-blue-100 dark:border-blue-900/40"
              }`}
            >
              <GripVertical size={16} className="shrink-0 cursor-grab text-blue-400" />
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-extrabold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">{index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-gray-800 dark:text-gray-100">{item.title}</span>
                <span dir="ltr" className="font-mono text-[11px] text-blue-600 dark:text-blue-300">{item.token}</span>
              </span>
              <button type="button" onClick={() => remove(name)} className="rounded-md p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20" aria-label={`حذف ${item.title}`} title="حذف متغیر">
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-blue-200 pt-3 dark:border-blue-900/40">
        {variables.filter(({ token }) => !selected.includes(token.replace(/[{}]/g, ""))).map((item) => {
          const name = item.token.replace(/[{}]/g, "");
          return (
            <button key={item.token} type="button" onClick={() => add(name)} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-2 text-xs font-semibold text-blue-700 transition hover:border-blue-400 dark:border-blue-900/50 dark:bg-[#111] dark:text-blue-300">
              <Plus size={14} />
              <span>{item.title}</span>
              <span dir="ltr" className="font-mono text-[10px]">{item.token}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DirectVariableButtons({
  variables,
  onInsert,
}: {
  variables: { token: string; title: string }[];
  onInsert: (token: string) => void;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1e1e1e]/50 dark:bg-[#111]">
      <div className="mb-2 text-xs font-bold text-gray-700 dark:text-gray-300">
        متغیرهای قابل استفاده در ارسال مستقیم
      </div>
      <div className="flex flex-wrap gap-2">
        {variables.map(({ token, title }) => (
          <button
            key={token}
            type="button"
            onClick={() => onInsert(token)}
            title={`افزودن ${title}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-[#3b82f6] hover:text-[#3b82f6] dark:border-[#1e1e1e] dark:bg-[#0a0a0a] dark:text-gray-200"
          >
            <Plus size={14} />
            <span>{title}</span>
            <span dir="ltr" className="font-mono text-[#3b82f6]">{token}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const variableChipClassName =
  "inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:border-blue-900/30 dark:bg-blue-900/10 dark:text-blue-300";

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
  const [testingConnection, setTestingConnection] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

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

      const loadedSettings = {
        ...defaultSettings,
        ...settingsResponse.data,
        public_source_address: settingsResponse.data.public_source_address || settingsResponse.data.source_address || "",
        dedicated_source_address: settingsResponse.data.dedicated_source_address || "",
        api_base_url: "https://smsapi.1b1.ir",
        api_timeout: 15,
      };
      setSettings(loadedSettings);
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
    value: boolean | string | number,
  ) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));

  };

  const insertDirectVariable = (
    field: "direct_welcome_sms_template" | "direct_after_call_sms_template",
    token: string,
  ) => {
    const current = settings[field] || "";
    const separator = current && !/\s$/.test(current) ? " " : "";
    updateSettingField(field, `${current}${separator}${token}`);
  };

  const welcomePatternOrder = parsePatternVariables(settings.welcome_pattern_variables, welcomeVariables);
  const afterCallPatternOrder = parsePatternVariables(settings.after_call_pattern_variables, afterCallVariables);

  const validateSettings = () => {
    if (settings.sms_enabled) {
      const hasPassword = settings.api_password.trim() || settings.has_api_password;
      if (!settings.api_username.trim() || !hasPassword) {
        setError("API Key و Password سامانه 1b1 را وارد کنید.");
        return false;
      }
      if (!settings.public_source_address.trim() && !settings.dedicated_source_address.trim()) {
        setError("حداقل یکی از شمارهٔ عمومی یا اختصاصی را وارد کنید.");
        return false;
      }
      if (settings.sms_mode === "direct" && !settings.public_source_address.trim()) {
        setError("برای ارسال مستقیم، شمارهٔ عمومی را وارد کنید.");
        return false;
      }
      if (settings.sms_mode === "pattern" && settings.welcome_sms_enabled && !settings.welcome_pattern_code.trim()) {
        setError("کد پترن پیام خوش‌آمدگویی را وارد کنید.");
        return false;
      }
      if (settings.sms_mode === "pattern" && settings.welcome_sms_enabled && welcomePatternOrder.length === 0) {
        setError("حداقل یک متغیر برای پترن خوش‌آمدگویی انتخاب کنید.");
        return false;
      }
      if (settings.sms_mode === "pattern" && settings.after_call_sms_enabled && !settings.after_call_pattern_code.trim()) {
        setError("کد پترن پیام پس از ثبت نهایی پرونده را وارد کنید.");
        return false;
      }
      if (settings.sms_mode === "pattern" && settings.after_call_sms_enabled && afterCallPatternOrder.length === 0) {
        setError("حداقل یک متغیر برای پترن پس از ثبت نهایی پرونده انتخاب کنید.");
        return false;
      }
      if (settings.sms_mode === "pattern" && !settings.manual_pattern_code.trim()) {
        setError("کد پترن ارسال تکی را وارد کنید.");
        return false;
      }
      if (settings.sms_mode === "direct" && settings.welcome_sms_enabled && !settings.direct_welcome_sms_template.trim()) {
        setError("متن پیام مستقیم خوش‌آمدگویی را وارد کنید.");
        return false;
      }
      if (settings.sms_mode === "direct" && settings.after_call_sms_enabled && !settings.direct_after_call_sms_template.trim()) {
        setError("متن پیام مستقیم پس از ثبت نهایی پرونده را وارد کنید.");
        return false;
      }
    }
    return true;
  };

  const saveSettings = async () => {
    setError("");
    setSuccessMessage("");

    if (!validateSettings()) return;

    setSavingSettings(true);

    try {
      const response = await smsApi.updateSettings(settings);

      setSettings({
        ...(response.data || settings),
          api_base_url: "https://smsapi.1b1.ir",
          api_username: response.data?.api_username ?? settings.api_username ?? "",
          source_address: response.data?.source_address ?? settings.source_address ?? "",
          public_source_address: response.data?.public_source_address ?? settings.public_source_address ?? settings.source_address ?? "",
          dedicated_source_address: response.data?.dedicated_source_address ?? settings.dedicated_source_address ?? "",
        api_timeout: 15,
      });
      setSuccessMessage(
        response.message || "تنظیمات پیامک با موفقیت ذخیره شد.",
      );
    } catch (err: any) {
      setError(err?.message || "خطا در ذخیره تنظیمات پیامک");
    } finally {
      setSavingSettings(false);
    }
  };

  const testConnection = async () => {
    setError("");
    setSuccessMessage("");
    setTestingConnection(true);
    try {
      const response = await smsApi.testConnection();
      setSuccessMessage(response.message);
    } catch (err: any) {
      setError(err?.message || "اتصال به 1b1 برقرار نشد.");
    } finally {
      setTestingConnection(false);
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

      if (!response.success || (response.data?.failed_count || 0) > 0) {
        setError(`${response.message}${response.errors?.length ? " | " + response.errors.slice(0, 3).map(e => `${e.mobile}: ${e.message}`).join(" | ") : ""}`);
      } else {
        setSuccessMessage(response.message || "ارسال گروهی با موفقیت ثبت شد.");
      }
      if ((response.data?.failed_count || 0) === 0) {
        setCampaignForm((prev) => ({ ...prev, message: "" }));
      }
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
                مدیریت ارسال مستقیم و پترنی با وب‌سرویس 1b1 و شماره‌های ارسال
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
                  مدیریت پیامک‌های خودکار مبتنی بر پترن‌های تأییدشده در 1b1
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white"><Wifi size={17} /> اتصال 1b1</h3>
                    <p className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">همه اطلاعات وب‌سرویس و شماره ارسال از همین بخش کنترل می‌شوند.</p>
                  </div>
                  <div className="min-w-[170px]">
                    <Checkbox name="sms_enabled" checked={settings.sms_enabled} onChange={e => updateSettingField("sms_enabled", e.target.checked)} label="فعال‌سازی" description="فعال/غیرفعال شدن کل بخش پیامک" />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <TextInput name="api_username" label="API Key سامانه 1b1" value={settings.api_username} onChange={e => updateSettingField("api_username", e.target.value)} placeholder="API Key را وارد کنید" dir="ltr" />
                  <TextInput name="api_token" type="password" label="کلید X-API-Key (در صورت اعلام 1b1)" value={settings.api_token} onChange={e => updateSettingField("api_token", e.target.value)} placeholder={settings.has_api_token ? "کلید ذخیره شده؛ برای تغییر وارد کنید" : "اختیاری"} dir="ltr" />
                  <PasswordInput name="api_password" label="Password سامانه 1b1" value={settings.api_password} onChange={e => updateSettingField("api_password", e.target.value)} placeholder={settings.has_api_password ? "رمز ذخیره شده؛ برای تغییر وارد کنید" : "Password API"} dir="ltr" />
                  <TextInput name="public_source_address" label="شمارهٔ عمومی برای ارسال مستقیم" value={settings.public_source_address} onChange={e => updateSettingField("public_source_address", e.target.value)} placeholder="شمارهٔ عمومی را وارد کنید" dir="ltr" />
                  <TextInput name="dedicated_source_address" label="شمارهٔ اختصاصی پترن" value={settings.dedicated_source_address} onChange={e => updateSettingField("dedicated_source_address", e.target.value)} placeholder="اختیاری؛ بعداً وارد می‌شود" dir="ltr" />
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/40 dark:bg-blue-900/10">
                  <div className="text-xs font-bold text-blue-900 dark:text-blue-200">روش ارسال پیام‌های خودکار</div>
                  <p className="mt-1 text-[11px] leading-6 text-blue-700 dark:text-blue-300">تا آماده شدن شمارهٔ اختصاصی پترن، حالت مستقیم را انتخاب کنید تا از شمارهٔ عمومی استفاده شود.</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <button type="button" onClick={() => updateSettingField("sms_mode", "direct")} className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition ${settings.sms_mode === "direct" ? "border-blue-500 bg-blue-600 text-white" : "border-blue-200 bg-white text-blue-800 hover:border-blue-400 dark:border-blue-900/50 dark:bg-[#111] dark:text-blue-200"}`}>
                      ارسال مستقیم با شمارهٔ عمومی
                    </button>
                    <button type="button" onClick={() => updateSettingField("sms_mode", "pattern")} className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition ${settings.sms_mode === "pattern" ? "border-blue-500 bg-blue-600 text-white" : "border-blue-200 bg-white text-blue-800 hover:border-blue-400 dark:border-blue-900/50 dark:bg-[#111] dark:text-blue-200"}`}>
                      ارسال پترنی با شمارهٔ اختصاصی
                    </button>
                  </div>
                </div>

                <p className="text-xs leading-6 text-gray-500 dark:text-gray-400">فقط دامنه رسمی 1b1 مجاز است. ابتدا تنظیمات را ذخیره کنید و بعد تست اتصال بگیرید.</p>
                <button type="button" disabled={testingConnection || loading || savingSettings} onClick={testConnection} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-800 dark:border-[#303030] dark:bg-[#181818] dark:text-gray-200">
                  {testingConnection ? <Loader2 size={16} className="animate-spin" /> : <Wifi size={16} />}
                  تست اتصال و دریافت اعتبار
                </button>
              </div>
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

              {settings.welcome_sms_enabled && (
                <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-200">
                      <Braces size={17} className="text-[#3b82f6]" />
                      الگوی پیام خوش‌آمدگویی
                    </div>
                    <p className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">
                      متن الگو در پنل 1b1 ساخته می‌شود؛ اینجا فقط شناسهٔ پترن و ترتیب متغیرهای آن را تنظیم کنید.
                    </p>
                  </div>

                  {settings.sms_mode === "pattern" ? (
                    <>
                      <TextInput
                        name="welcome_pattern_code"
                        label="کد پترن 1b1"
                        value={settings.welcome_pattern_code || ""}
                        onChange={(event) => updateSettingField("welcome_pattern_code", event.target.value.replace(/\D/g, ""))}
                        placeholder="کد پترن را از پنل 1b1 وارد کنید"
                        helper="این مقدار قابل تغییر است و هنگام ارسال به patternId تبدیل می‌شود."
                        dir="ltr"
                      />
                      <PatternVariablePicker
                        value={settings.welcome_pattern_variables || ""}
                        variables={welcomeVariables}
                        onChange={(value) => updateSettingField("welcome_pattern_variables", value)}
                      />
                    </>
                  ) : (
                    <>
                      <Textarea
                        name="direct_welcome_sms_template"
                        label="متن پیام مستقیم خوش‌آمدگویی"
                        value={settings.direct_welcome_sms_template || ""}
                        onChange={(event) => updateSettingField("direct_welcome_sms_template", event.target.value)}
                        maxLength={1000}
                        rows={4}
                        dir="rtl"
                        placeholder="سلام {name} عزیز، به سالار سلامت خوش آمدید."
                        helper="شمارهٔ عمومی استفاده می‌شود و لغو11 خودکار به انتهای پیام اضافه می‌شود."
                      />
                      <DirectVariableButtons
                        variables={welcomeVariables}
                        onInsert={(token) => insertDirectVariable("direct_welcome_sms_template", token)}
                      />
                    </>
                  )}
                </div>
              )}

              <Checkbox
                name="after_call_sms_enabled"
                checked={settings.after_call_sms_enabled}
                onChange={(event) =>
                  updateSettingField(
                    "after_call_sms_enabled",
                    event.target.checked,
                  )
                }
                label="پیامک اطلاع‌رسانی پس از ثبت نهایی پرونده"
                description="ارسال خودکار پیامک بلافاصله پس از ثبت نهایی پرونده"
              />

              {settings.after_call_sms_enabled && (
                <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-200">
                      <Braces size={17} className="text-[#3b82f6]" />
                      الگوی پیام پس از ثبت نهایی پرونده
                    </div>
                    <p className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">
                      متن الگو در پنل 1b1 ساخته می‌شود؛ اینجا فقط شناسهٔ پترن و ترتیب متغیرهای آن را تنظیم کنید.
                    </p>
                  </div>

                  {settings.sms_mode === "pattern" ? (
                    <>
                      <TextInput
                        name="after_call_pattern_code"
                        label="کد پترن 1b1"
                        value={settings.after_call_pattern_code || ""}
                        onChange={(event) => updateSettingField("after_call_pattern_code", event.target.value.replace(/\D/g, ""))}
                        placeholder="کد پترن را از پنل 1b1 وارد کنید"
                        helper="این مقدار قابل تغییر است و هنگام ارسال به patternId تبدیل می‌شود."
                        dir="ltr"
                      />
                      <PatternVariablePicker
                        value={settings.after_call_pattern_variables || ""}
                        variables={afterCallVariables}
                        onChange={(value) => updateSettingField("after_call_pattern_variables", value)}
                      />
                    </>
                  ) : (
                    <>
                      <Textarea
                        name="direct_after_call_sms_template"
                        label="متن پیام مستقیم پس از ثبت نهایی پرونده"
                        value={settings.direct_after_call_sms_template || ""}
                        onChange={(event) => updateSettingField("direct_after_call_sms_template", event.target.value)}
                        maxLength={1000}
                        rows={4}
                        dir="rtl"
                        placeholder="سلام {name} عزیز، از تماس شما سپاسگزاریم."
                        helper="شمارهٔ عمومی استفاده می‌شود و لغو11 خودکار به انتهای پیام اضافه می‌شود."
                      />
                      <DirectVariableButtons
                        variables={afterCallVariables}
                        onInsert={(token) => insertDirectVariable("direct_after_call_sms_template", token)}
                      />
                    </>
                  )}
                </div>
              )}

              {settings.sms_mode === "pattern" && <div className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/40 dark:bg-blue-900/10">
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-200">متن ارسال تکی و گروهی</h3>
                <p className="text-xs leading-6 text-gray-600 dark:text-gray-400">در این دو بخش متغیر ثابت فقط <code dir="ltr">message</code> است؛ بنابراین دیگر فیلد جدا برای ترتیب متغیرها نمایش داده نمی‌شود.</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-white/70 bg-white/80 p-4 dark:border-white/10 dark:bg-black/10">
                    <TextInput
                      name="manual_pattern_code"
                      label="کد پترن ارسال تکی"
                      value={settings.manual_pattern_code || ""}
                      onChange={(event) => updateSettingField("manual_pattern_code", event.target.value.replace(/\D/g, ""))}
                      placeholder="کد پترن را از پنل 1b1 وارد کنید"
                      helper="پترن 1b1 باید فقط متغیر {0} داشته باشد. متن پیام به‌عنوان پارامتر اول ارسال می‌شود."
                      dir="ltr"
                    />
                    <div className="flex flex-wrap gap-2">
                      <span className={variableChipClassName} dir="ltr">1. message → {`{0}`}</span>
                    </div>
                  </div>
                  <div className="space-y-3 rounded-xl border border-white/70 bg-white/80 p-4 dark:border-white/10 dark:bg-black/10">
                    <div className="flex flex-wrap gap-2">
                      <span className={variableChipClassName} dir="ltr">1. message</span>
                    </div>
                  </div>
                </div>
              </div>}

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
                  ارسال برای گروه مشتریان با روش انتخاب‌شده در تنظیمات
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {!settings.sms_enabled && <p className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300"><AlertTriangle size={16} /> ارسال پیامک در تنظیمات غیرفعال است.</p>}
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
                placeholder="مقدار متغیر message در پترن ارسال گروهی..."
                helper={`مقدار متغیر message طبق پترن تأییدشده؛ ${campaignForm.message.length} / 1000 کاراکتر`}
                rows={5}
                required
              />

              <button
                type="button"
                onClick={sendCampaign}
                disabled={sendingCampaign || loading || !settings.sms_enabled || (settings.sms_mode === "pattern" && !settings.campaign_pattern_code)}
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
                      {(item.sent_count || 0) > 0 && (item.failed_count || 0) > 0
                        ? <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">نیمه‌موفق</span>
                        : <StatusBadge status={item.status} />}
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
