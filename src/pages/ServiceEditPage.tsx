import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Loader2, Save, Wrench } from "lucide-react";
import { personnelApi, servicesApi, type Personnel, type ServicePayload } from "../lib/api-client";
import TextInput from "../components/ui/TextInput";
import Textarea from "../components/ui/Textarea";
import Checkbox from "../components/ui/Checkbox";
import Dropdown, { type DropdownOption } from "../components/ui/Dropdown";
import { useToast } from "../components/ui/ToastProvider";
import {
  hasErrors,
  maxLength,
  required,
  validateFields,
  type ValidationErrors,
} from "../lib/validation";

type ServiceFormState = {
  name: string;
  description: string;
  personnel_id: string;
  is_active: boolean;
};

const initialForm: ServiceFormState = {
  name: "",
  description: "",
  personnel_id: "",
  is_active: true,
};

export default function ServiceEditPage() {
  const navigate = useNavigate();
  const params = useParams();
  const toast = useToast();

  const serviceId = Number(params.id);

  const [form, setForm] = useState<ServiceFormState>(initialForm);
  const [errors, setErrors] = useState<ValidationErrors<ServiceFormState>>({});
  const [pageLoading, setPageLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [personnelLoading, setPersonnelLoading] = useState(true);

  useEffect(() => {
    personnelApi.list({ limit: 100 })
      .then((response) => setPersonnel(response.data || []))
      .catch(() => setPersonnel([]))
      .finally(() => setPersonnelLoading(false));
  }, []);

  const personnelOptions: DropdownOption[] = personnel.map((item) => ({
    value: String(item.id),
    label: item.full_name,
    description: `${item.position} • ${item.phone}`,
  }));

  const updateField = <K extends keyof ServiceFormState>(
    key: K,
    value: ServiceFormState[K],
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
      name: [
        required("نام خدمت الزامی است."),
        maxLength(255, "نام خدمت نباید بیشتر از ۲۵۵ کاراکتر باشد."),
      ],
    });
  };

  useEffect(() => {
    const loadService = async () => {
      setPageLoading(true);
      setGeneralError("");

      if (!serviceId || Number.isNaN(serviceId)) {
        const message = "شناسه خدمت معتبر نیست.";

        setGeneralError(message);
        toast.error(message);
        setPageLoading(false);
        return;
      }

      try {
        const response = await servicesApi.show(serviceId);
        const service = response.data;

        setForm({
          name: service.name || "",
          description: service.description || "",
          personnel_id: service.personnel_id ? String(service.personnel_id) : "",
          is_active: Boolean(service.is_active),
        });
      } catch (err: any) {
        const message = err?.message || "دریافت اطلاعات خدمت انجام نشد.";

        setGeneralError(message);
        toast.error(message);
      } finally {
        setPageLoading(false);
      }
    };

    loadService();
  }, [serviceId, toast]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    setGeneralError("");

    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      toast.error("لطفاً خطاهای فرم را اصلاح کنید.");
      return;
    }

    const payload: ServicePayload = {
      name: form.name.trim(),
      description: form.description.trim(),
      personnel_id: form.personnel_id ? Number(form.personnel_id) : null,
      is_active: form.is_active,
    };

    setSubmitLoading(true);

    try {
      await servicesApi.update(serviceId, payload);

      toast.success("خدمت با موفقیت ذخیره شد.");
      navigate("/services", { replace: true });
    } catch (err: any) {
      const message = err?.message || "ویرایش خدمت انجام نشد.";

      setGeneralError(message);
      toast.error(message);
    } finally {
      setSubmitLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <main className="flex min-h-[400px] items-center justify-center p-4 sm:p-6">
        <Loader2 className="h-7 w-7 animate-spin text-[#3b82f6]" />
      </main>
    );
  }

  return (
    <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Wrench size={20} className="text-[#3b82f6]" />

              <h1 className="text-base font-bold text-gray-900 dark:text-white">
                ویرایش خدمت
              </h1>
            </div>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              اطلاعات خدمت را ویرایش کنید.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/services")}
            disabled={submitLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            <ArrowRight size={17} />
            بازگشت
          </button>
        </div>
      </section>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            label="نام خدمت"
            required
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="نام خدمت"
            error={errors.name}
            containerClassName="md:col-span-2"
          />

          <Textarea
            label="توضیحات"
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="توضیحات خدمت..."
            rows={5}
            error={errors.description}
            containerClassName="md:col-span-2"
          />

          <Dropdown
            label="پرسنل خدمت"
            value={form.personnel_id}
            options={personnelOptions}
            onChange={(value) => updateField("personnel_id", value)}
            placeholder="انتخاب پرسنل خدمت"
            searchable
            searchPlaceholder="جستجوی نام، سمت یا شماره..."
            loading={personnelLoading}
            helper="اختیاری"
            containerClassName="md:col-span-2"
          />

          <Checkbox
            label="خدمت فعال باشد"
            checked={form.is_active}
            onChange={(event) => updateField("is_active", event.target.checked)}
            error={errors.is_active}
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
            onClick={() => navigate("/services")}
            disabled={submitLoading}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            انصراف
          </button>

          <button
            type="submit"
            disabled={submitLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitLoading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            ذخیره تغییرات
          </button>
        </div>
      </form>
    </main>
  );
}
