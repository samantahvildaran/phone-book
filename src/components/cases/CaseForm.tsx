import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BriefcaseMedical,
  CircleDollarSign,
  ClipboardList,
  UserRound,
} from "lucide-react";
import {
  contactsApi,
  CONTACTS_PAGE_SIZE,
  type CustomerCasePayload,
  type CustomerCaseStatus,
  type CustomerLookup,
} from "../../lib/api-client";
import type { ValidationErrors } from "../../lib/validation";
import TextInput from "../ui/TextInput";
import Textarea from "../ui/Textarea";
import Dropdown, { type DropdownOption } from "../ui/Dropdown";
import JalaliDatePicker from "../ui/JalaliDatePicker";
import MultiSelect from "../ui/MultiSelect";
import { useServiceSearch, serviceOption } from "../../hooks/useCatalogSearch";
import MoneyInput from "../ui/MoneyInput";
import TimePicker from "../ui/TimePicker";

export type CaseFormState = {
  customer_id: string;
  service_ids: string[];
  case_number: string;
  case_date: string;
  admission_type: string;
  mission_date: string;
  contact_time: string;
  action_time: string;
  subscription_code: string;
  caller_name: string;
  mission_type: string;
  shift: string;
  admission_responsible: string;
  national_code: string;
  postal_code: string;
  address: string;
  gender: string;
  age: string;
  medical_history: string;
  vehicle: string;
  start_km: string;
  end_km: string;
  driver_name: string;
  doctor_name: string;
  nurse_name: string;
  mission_report: string;
  equipment_materials: string;
  final_amount: string;
  remaining_amount: string;
  discount: string;
  received_amount: string;
  other_costs: string;
  receipt_type: string;
  total_amount: string;
  payment_method: string;
  mission_end_time: string;
  mission_end_date: string;
  doctor_recommendations: string;
  receiver_after_mission: string;
};

export const emptyCaseForm: CaseFormState = {
  customer_id: "",
  service_ids: [],
  case_number: "",
  case_date: "",
  admission_type: "",
  mission_date: "",
  contact_time: "",
  action_time: "",
  subscription_code: "",
  caller_name: "",
  mission_type: "",
  shift: "",
  admission_responsible: "",
  national_code: "",
  postal_code: "",
  address: "",
  gender: "",
  age: "",
  medical_history: "",
  vehicle: "",
  start_km: "",
  end_km: "",
  driver_name: "",
  doctor_name: "",
  nurse_name: "",
  mission_report: "",
  equipment_materials: "",
  final_amount: "",
  remaining_amount: "",
  discount: "",
  received_amount: "",
  other_costs: "",
  receipt_type: "",
  total_amount: "",
  payment_method: "",
  mission_end_time: "",
  mission_end_date: "",
  doctor_recommendations: "",
  receiver_after_mission: "",
};

export function buildCasePayload(
  form: CaseFormState,
  status?: CustomerCaseStatus,
): CustomerCasePayload {
  return {
    ...form,
    customer_id: Number(form.customer_id),
    service_ids: form.service_ids.map(Number),
    status,
    gender: form.gender as CustomerCasePayload["gender"],
    payment_method:
      form.payment_method as CustomerCasePayload["payment_method"],
  };
}

type CaseFormProps = {
  form: CaseFormState;
  errors: ValidationErrors<CaseFormState>;
  customer: CustomerLookup | null;
  disabled?: boolean;
  onChange: <K extends keyof CaseFormState>(
    key: K,
    value: CaseFormState[K],
  ) => void;
  onCustomerChange: (customer: CustomerLookup) => void;
};

const genderOptions: DropdownOption[] = [
  { label: "بدون انتخاب", value: "" },
  { label: "مرد", value: "male" },
  { label: "زن", value: "female" },
];

const paymentOptions: DropdownOption[] = [
  { label: "بدون انتخاب", value: "" },
  { label: "نقد", value: "cash" },
  { label: "چک", value: "check" },
  { label: "کارت‌خوان", value: "card_reader" },
  { label: "واریز", value: "bank_transfer" },
  { label: "بدهکاری", value: "debt" },
];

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
      <div className="mb-5 flex items-center gap-2">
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

function SelectedCustomer({ customer }: { customer: CustomerLookup }) {
  const services = customer.services || [];

  return (
    <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 dark:border-blue-900/40 dark:bg-blue-500/5 md:col-span-2">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div>
          <div className="text-[11px] font-semibold text-gray-500">
            نام مشتری
          </div>
          <div className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
            {customer.full_name || customer.first_name}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-gray-500">
            شماره همراه
          </div>
          <div
            dir="ltr"
            className="mt-1 text-left text-sm font-semibold text-gray-900 dark:text-white"
          >
            {customer.mobile || "-"}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-gray-500">
            تلفن ثابت
          </div>
          <div
            dir="ltr"
            className="mt-1 text-left text-sm font-semibold text-gray-900 dark:text-white"
          >
            {customer.phone || "-"}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-gray-500">کد ملی</div>
          <div dir="ltr" className="mt-1 text-left text-sm font-semibold text-gray-900 dark:text-white">
            {customer.national_code || "-"}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-gray-500">کد پستی</div>
          <div dir="ltr" className="mt-1 text-left text-sm font-semibold text-gray-900 dark:text-white">
            {customer.postal_code || "-"}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-gray-500">آدرس</div>
          <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {customer.address || "-"}
          </div>
        </div>
      </div>

      {services.length > 0 && (
        <div className="mt-3 border-t border-blue-100 pt-3 dark:border-blue-900/30">
          <div className="text-[11px] font-semibold text-gray-500">
            خدمات ثبت‌شده قبلی مشتری
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {services.map((service) => (
              <span
                key={service.id}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 shadow-sm dark:bg-[#111] dark:text-blue-300"
              >
                {service.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CaseForm({
  form,
  errors,
  customer,
  disabled,
  onChange,
  onCustomerChange,
}: CaseFormProps) {
  const serviceSearch = useServiceSearch(form.service_ids);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerItems, setCustomerItems] = useState<CustomerLookup[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCustomersLoading(true);

      try {
        const response = await contactsApi.list({
          search: customerSearch.trim() || undefined,
          page: 1,
          limit: CONTACTS_PAGE_SIZE,
        });

        if (!cancelled) {
          setCustomerItems(response.data);
        }
      } catch {
        if (!cancelled) setCustomerItems([]);
      } finally {
        if (!cancelled) setCustomersLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [customerSearch]);

  const availableCustomers = useMemo(() => {
    if (customer && !customerItems.some((item) => item.id === customer.id)) {
      return [customer, ...customerItems];
    }

    return customerItems;
  }, [customer, customerItems]);

  const customerOptions = useMemo<DropdownOption[]>(
    () =>
      availableCustomers.map((item) => ({
        label:
          item.full_name ||
          [item.first_name, item.last_name].filter(Boolean).join(" ") ||
          `مشتری ${item.id}`,
        value: String(item.id),
        description: [item.mobile, item.company].filter(Boolean).join(" • "),
      })),
    [availableCustomers],
  );

  const handleCustomerSelect = (value: string) => {
    const selected = availableCustomers.find(
      (item) => String(item.id) === value,
    );

    if (selected) onCustomerChange(selected);
  };

  return (
    <div className="space-y-4">
      <Section title="مشتری و خدمات" icon={<UserRound size={18} />}>
        <div className="grid gap-4 md:grid-cols-2">
          <Dropdown
            label="مشتری"
            value={form.customer_id}
            options={customerOptions}
            onChange={(value) => handleCustomerSelect(value)}
            error={errors.customer_id}
            required
            disabled={disabled}
            searchable
            searchPlaceholder="جستجوی نام، موبایل، تلفن یا شرکت..."
            onSearchChange={setCustomerSearch}
            loading={customersLoading}
            filterLocally={false}
            emptyText="مشتری‌ای پیدا نشد."
            placeholder="انتخاب مشتری"
          />

          <MultiSelect
            label="خدمات مورد نیاز بیمار"
            value={form.service_ids}
            options={serviceSearch.items.map((service) => serviceOption(service, form.service_ids))}
            selectedOptions={serviceSearch.selected.map((service) => serviceOption(service, form.service_ids))}
            onSearchChange={serviceSearch.setSearch}
            filterLocally={false}
            loading={serviceSearch.loading}
            emptyText={serviceSearch.error || "خدمتی با این عبارت پیدا نشد."}
            onChange={(value) => onChange("service_ids", value)}
            error={errors.service_ids}
            disabled={disabled}
            placeholder="انتخاب یک یا چند خدمت"
            searchPlaceholder="نام خدمت را جستجو کنید..."
            helper="اختیاری؛ خدمات قبلی مشتری هنگام انتخاب او به‌صورت خودکار انتخاب می‌شوند و قابل تغییر هستند."
          />

          {customer && <SelectedCustomer customer={customer} />}
        </div>
      </Section>

      <Section title="اطلاعات پایه پرونده" icon={<ClipboardList size={18} />}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <TextInput
            label="شماره پرونده"
            value={form.case_number}
            onChange={(event) =>
              onChange("case_number", event.target.value.replace(/\D/g, ""))
            }
            placeholder="در صورت خالی بودن خودکار ساخته می‌شود"
            inputMode="numeric"
            dir="ltr"
            className="text-left"
            disabled={disabled}
          />

          <JalaliDatePicker
            label="تاریخ"
            value={form.case_date}
            disabled={disabled}
            onChange={(value) => onChange("case_date", value)}
            placeholder="انتخاب تاریخ"
          />

          <TextInput
            label="نوع پذیرش"
            value={form.admission_type}
            onChange={(event) => onChange("admission_type", event.target.value)}
            placeholder="نوع پذیرش"
            disabled={disabled}
          />

          <JalaliDatePicker
            label="تاریخ مأموریت"
            value={form.mission_date}
            disabled={disabled}
            onChange={(value) => onChange("mission_date", value)}
            placeholder="انتخاب تاریخ مأموریت"
          />

          <TimePicker
            label="زمان تماس"
            value={form.contact_time}
            onChange={(value) => onChange("contact_time", value)}
            disabled={disabled}
            helper="قالب ۲۴ ساعته"
          />

          <TimePicker
            label="زمان اقدام"
            value={form.action_time}
            onChange={(value) => onChange("action_time", value)}
            disabled={disabled}
            helper="قالب ۲۴ ساعته"
          />

          <TextInput
            label="کد اشتراک"
            value={form.subscription_code}
            onChange={(event) =>
              onChange("subscription_code", event.target.value)
            }
            placeholder="کد اشتراک"
            disabled={disabled}
          />

          <TextInput
            label="تماس‌گیرنده"
            value={form.caller_name}
            onChange={(event) => onChange("caller_name", event.target.value)}
            placeholder="نام تماس‌گیرنده"
            disabled={disabled}
          />

          <TextInput
            label="نوع مأموریت"
            value={form.mission_type}
            onChange={(event) => onChange("mission_type", event.target.value)}
            placeholder="نوع مأموریت"
            disabled={disabled}
          />

          <TextInput
            label="شیفت"
            value={form.shift}
            onChange={(event) => onChange("shift", event.target.value)}
            placeholder="شیفت"
            disabled={disabled}
          />

          <TextInput
            label="مسئول پذیرش"
            value={form.admission_responsible}
            onChange={(event) =>
              onChange("admission_responsible", event.target.value)
            }
            placeholder="نام مسئول پذیرش"
            disabled={disabled}
          />
        </div>
      </Section>

      <Section title="اطلاعات مددخواه" icon={<BriefcaseMedical size={18} />}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <TextInput
            label="کد ملی"
            value={form.national_code}
            onChange={(event) =>
              onChange("national_code", event.target.value.replace(/\D/g, ""))
            }
            inputMode="numeric"
            dir="ltr"
            className="text-left"
            placeholder="کد ملی"
            disabled={disabled}
          />

          <TextInput
            label="کد پستی"
            value={form.postal_code}
            onChange={(event) =>
              onChange("postal_code", event.target.value.replace(/\D/g, ""))
            }
            inputMode="numeric"
            dir="ltr"
            className="text-left"
            placeholder="کد پستی"
            disabled={disabled}
          />

          <Textarea
            label="آدرس"
            value={form.address}
            onChange={(event) => onChange("address", event.target.value)}
            placeholder="آدرس مددخواه"
            rows={3}
            containerClassName="md:col-span-2 xl:col-span-3"
            disabled={disabled}
          />

          <Dropdown
            label="جنسیت"
            value={form.gender}
            options={genderOptions}
            onChange={(value) => onChange("gender", value)}
            disabled={disabled}
          />

          <TextInput
            label="سن"
            type="number"
            min="0"
            max="150"
            value={form.age}
            onChange={(event) => onChange("age", event.target.value)}
            inputMode="numeric"
            dir="ltr"
            className="text-left"
            disabled={disabled}
          />

          <Textarea
            label="شرح حال مددخواه"
            value={form.medical_history}
            onChange={(event) =>
              onChange("medical_history", event.target.value)
            }
            placeholder="شرح حال مددخواه"
            rows={5}
            containerClassName="md:col-span-2 xl:col-span-3"
            disabled={disabled}
          />
        </div>
      </Section>

      <Section title="ماموریت و تیم" icon={<BriefcaseMedical size={18} />}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <TextInput
            label="وسیله نقلیه"
            value={form.vehicle}
            onChange={(event) => onChange("vehicle", event.target.value)}
            placeholder="وسیله نقلیه"
            disabled={disabled}
          />

          <TextInput
            label="کیلومتر شروع"
            type="number"
            min="0"
            step="0.1"
            value={form.start_km}
            onChange={(event) => onChange("start_km", event.target.value)}
            dir="ltr"
            className="text-left"
            disabled={disabled}
          />

          <TextInput
            label="کیلومتر پایان"
            type="number"
            min="0"
            step="0.1"
            value={form.end_km}
            onChange={(event) => onChange("end_km", event.target.value)}
            dir="ltr"
            className="text-left"
            disabled={disabled}
          />

          <TextInput
            label="راننده"
            value={form.driver_name}
            onChange={(event) => onChange("driver_name", event.target.value)}
            placeholder="نام راننده"
            disabled={disabled}
          />

          <TextInput
            label="پزشک"
            value={form.doctor_name}
            onChange={(event) => onChange("doctor_name", event.target.value)}
            placeholder="نام پزشک"
            disabled={disabled}
          />

          <TextInput
            label="پرستار"
            value={form.nurse_name}
            onChange={(event) => onChange("nurse_name", event.target.value)}
            placeholder="نام پرستار"
            disabled={disabled}
          />

          <Textarea
            label="گزارش مأموریت"
            value={form.mission_report}
            onChange={(event) => onChange("mission_report", event.target.value)}
            placeholder="گزارش مأموریت"
            rows={5}
            containerClassName="md:col-span-2 xl:col-span-3"
            disabled={disabled}
          />

          <Textarea
            label="تجهیزات و مواد مصرفی"
            value={form.equipment_materials}
            onChange={(event) =>
              onChange("equipment_materials", event.target.value)
            }
            placeholder="تجهیزات و مواد مصرفی"
            rows={4}
            containerClassName="md:col-span-2 xl:col-span-3"
            disabled={disabled}
          />
        </div>
      </Section>

      <Section title="اطلاعات مالی" icon={<CircleDollarSign size={18} />}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            ["final_amount", "مبلغ نهایی"],
            ["remaining_amount", "مبلغ مانده"],
            ["discount", "تخفیف"],
            ["received_amount", "مبلغ دریافتی"],
            ["other_costs", "سایر هزینه‌ها"],
            ["total_amount", "جمع"],
          ].map(([key, label]) => (
            <MoneyInput
              key={key}
              label={label}
              value={form[key as keyof CaseFormState] as string}
              onChange={(value) =>
                onChange(key as keyof CaseFormState, value as never)
              }
              disabled={disabled}
            />
          ))}

          <TextInput
            label="نوع دریافت"
            value={form.receipt_type}
            onChange={(event) => onChange("receipt_type", event.target.value)}
            placeholder="نوع دریافت"
            disabled={disabled}
          />

          <Dropdown
            label="نحوه پرداخت"
            value={form.payment_method}
            options={paymentOptions}
            onChange={(value) => onChange("payment_method", value)}
            disabled={disabled}
          />
        </div>
      </Section>

      <Section title="پایان مأموریت" icon={<ClipboardList size={18} />}>
        <div className="grid gap-4 md:grid-cols-2">
          <JalaliDatePicker
            label="تاریخ پایان مأموریت"
            value={form.mission_end_date}
            disabled={disabled}
            onChange={(value) => onChange("mission_end_date", value)}
            placeholder="انتخاب تاریخ پایان مأموریت"
          />

          <TimePicker
            label="ساعت پایان مأموریت"
            value={form.mission_end_time}
            onChange={(value) => onChange("mission_end_time", value)}
            disabled={disabled}
            helper="قالب ۲۴ ساعته"
          />

          <Textarea
            label="توضیحات و توصیه‌های پزشک"
            value={form.doctor_recommendations}
            onChange={(event) =>
              onChange("doctor_recommendations", event.target.value)
            }
            placeholder="توضیحات و توصیه‌های پزشک"
            rows={4}
            containerClassName="md:col-span-2"
            disabled={disabled}
          />

          <TextInput
            label="گیرنده حکم پس از پایان مأموریت"
            value={form.receiver_after_mission}
            onChange={(event) =>
              onChange("receiver_after_mission", event.target.value)
            }
            placeholder="نام گیرنده"
            containerClassName="md:col-span-2"
            disabled={disabled}
          />
        </div>
      </Section>
    </div>
  );
}
