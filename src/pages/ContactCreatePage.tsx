import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Save } from "lucide-react";
import { contactsApi, type ContactPayload } from "../lib/api-client";
import TextInput from "../components/ui/TextInput";
import Textarea from "../components/ui/Textarea";
import JalaliDatePicker from "../components/ui/JalaliDatePicker";
import RadioGroup, { customerGenderOptions } from "../components/ui/RadioGroup";
import { useToast } from "../components/ui/ToastProvider";
import {
  email,
  hasErrors,
  maxLength,
  mobile,
  required,
  validateFields,
  type ValidationErrors,
} from "../lib/validation";

type ContactFormState = {
  first_name: string;
  last_name: string;
  gender: "male" | "female" | "";
  mobile: string;
  phone: string;
  email: string;
  company: string;
  acquaintance_type: string;
  national_code: string;
  postal_code: string;
  address: string;
  birth_date: string;
  first_purchase_date: string;
  first_service_date: string;
  description: string;
};

const initialForm: ContactFormState = {
  first_name: "",
  last_name: "",
  gender: "male",
  mobile: "",
  phone: "",
  email: "",
  company: "",
  acquaintance_type: "",
  national_code: "",
  postal_code: "",
  address: "",
  birth_date: "",
  first_purchase_date: "",
  first_service_date: "",
  description: "",
};

export default function ContactCreatePage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState<ContactFormState>(initialForm);
  const [errors, setErrors] = useState<ValidationErrors<ContactFormState>>({});
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");

  const updateField = <K extends keyof ContactFormState>(
    key: K,
    value: ContactFormState[K],
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
    }));

    setGeneralError("");
  };

  const validateForm = () => {
    return validateFields(form, {
      first_name: [
        required("نام الزامی است."),
        maxLength(100, "نام نباید بیشتر از ۱۰۰ کاراکتر باشد."),
      ],
      last_name: [
        maxLength(100, "نام خانوادگی نباید بیشتر از ۱۰۰ کاراکتر باشد."),
      ],
      mobile: [
        required("شماره موبایل الزامی است."),
        mobile("شماره تماس باید فقط شامل ارقام باشد."),
      ],
      phone: [maxLength(20, "شماره تلفن نباید بیشتر از ۲۰ کاراکتر باشد.")],
      email: [
        email("فرمت ایمیل معتبر نیست."),
        maxLength(255, "ایمیل نباید بیشتر از ۲۵۵ کاراکتر باشد."),
      ],
      company: [maxLength(255, "نام شرکت نباید بیشتر از ۲۵۵ کاراکتر باشد.")],
      acquaintance_type: [
        maxLength(255, "نوع آشنایی نباید بیشتر از ۲۵۵ کاراکتر باشد."),
      ],
      national_code: [maxLength(20, "کد ملی نباید بیشتر از ۲۰ رقم باشد.")],
      postal_code: [maxLength(20, "کد پستی نباید بیشتر از ۲۰ رقم باشد.")],
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    setGeneralError("");

    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      toast.error("لطفاً خطاهای فرم را اصلاح کنید.");
      return;
    }

    const payload: ContactPayload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      gender: form.gender || null,
      mobile: form.mobile.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      company: form.company.trim(),
      acquaintance_type: form.acquaintance_type.trim(),
      national_code: form.national_code.trim(),
      postal_code: form.postal_code.trim(),
      address: form.address.trim(),
      birth_date: form.birth_date,
      first_purchase_date: form.first_purchase_date,
      first_service_date: form.first_service_date,
      description: form.description.trim(),
    };

    setLoading(true);

    try {
      await contactsApi.create(payload);

      toast.success("مشتری با موفقیت ثبت شد.");
      navigate("/contacts", { replace: true });
    } catch (err: any) {
      const message = err?.message || "ثبت مشتری انجام نشد.";

      setGeneralError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <h1 className="text-base font-bold text-gray-900 dark:text-white">
          افزودن مشتری
        </h1>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          اطلاعات مشتری را وارد کنید.
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            label="نام"
            required
            value={form.first_name}
            onChange={(e) => updateField("first_name", e.target.value)}
            placeholder="نام"
            error={errors.first_name}
          />

          <TextInput
            label="نام خانوادگی"
            value={form.last_name}
            onChange={(e) => updateField("last_name", e.target.value)}
            placeholder="نام خانوادگی"
            error={errors.last_name}
          />

          <TextInput
            label="شماره موبایل"
            required
            value={form.mobile}
            onChange={(e) => updateField("mobile", e.target.value)}
            placeholder="09، 9، 02 یا هر شماره معتبر"
            dir="ltr"
            className="text-left"
            error={errors.mobile}
          />

          <TextInput
            label="تلفن ثابت"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="شماره ثابت"
            dir="ltr"
            className="text-left"
            error={errors.phone}
          />

          <RadioGroup
            label="جنسیت"
            value={form.gender}
            options={customerGenderOptions}
            required
            onChange={(value) =>
              updateField("gender", value as ContactFormState["gender"])
            }
            className="md:col-span-2"
          />

          <TextInput
            label="ایمیل"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="ایمیل"
            dir="ltr"
            className="text-left"
            error={errors.email}
          />

          <TextInput
            label="شرکت / عنوان"
            value={form.company}
            onChange={(e) => updateField("company", e.target.value)}
            placeholder="نام شرکت"
            error={errors.company}
          />

          <TextInput
            label="نوع آشنایی"
            value={form.acquaintance_type}
            onChange={(e) => updateField("acquaintance_type", e.target.value)}
            placeholder="نحوه آشنایی"
            error={errors.acquaintance_type}
          />

          <TextInput
            label="کد ملی"
            value={form.national_code}
            onChange={(e) =>
              updateField("national_code", e.target.value.replace(/\D/g, ""))
            }
            placeholder="کد ملی"
            inputMode="numeric"
            dir="ltr"
            className="text-left"
            error={errors.national_code}
          />

          <TextInput
            label="کد پستی"
            value={form.postal_code}
            onChange={(e) =>
              updateField("postal_code", e.target.value.replace(/\D/g, ""))
            }
            placeholder="کد پستی"
            inputMode="numeric"
            dir="ltr"
            className="text-left"
            error={errors.postal_code}
          />

          <JalaliDatePicker
            label="تاریخ تولد"
            value={form.birth_date}
            onChange={(gregorianValue) =>
              updateField("birth_date", gregorianValue)
            }
            placeholder="انتخاب تاریخ تولد"
            error={errors.birth_date}
          />

          <JalaliDatePicker
            label="تاریخ اولین خدمات"
            value={form.first_service_date}
            onChange={(gregorianValue) =>
              updateField("first_service_date", gregorianValue)
            }
            placeholder="انتخاب تاریخ اولین خدمات"
            error={errors.first_service_date}
          />

          <TextInput
            label="آدرس"
            value={form.address}
            onChange={(e) => updateField("address", e.target.value)}
            placeholder="آدرس"
            error={errors.address}
            containerClassName="md:col-span-2"
          />

          <Textarea
            label="توضیحات"
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="توضیحات اختیاری"
            rows={4}
            error={errors.description}
            containerClassName="md:col-span-2"
          />
        </div>

        {generalError && (
          <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-right text-xs text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
            {generalError}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate("/contacts")}
            disabled={loading}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            انصراف
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            ذخیره مشتری
          </button>
        </div>
      </form>
    </main>
  );
}
