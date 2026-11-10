import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, Save } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import CaseForm, {
  buildCasePayload,
  emptyCaseForm,
  type CaseFormState,
} from "../../components/cases/CaseForm";
import { useToast } from "../../components/ui/ToastProvider";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import {
  casesApi,
  contactsApi,
  servicesApi,
  type CustomerCaseStatus,
  type CustomerLookup,
  type Service,
} from "../../lib/api-client";
import {
  hasErrors,
  required,
  validateFields,
  type ValidationErrors,
} from "../../lib/validation";

export default function CaseCreatePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState<CaseFormState>({ ...emptyCaseForm });
  const [customer, setCustomer] = useState<CustomerLookup | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [errors, setErrors] = useState<ValidationErrors<CaseFormState>>({});
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [generalError, setGeneralError] = useState("");
  const [finalizeConfirmOpen, setFinalizeConfirmOpen] = useState(false);

  useEffect(() => {
    const loadInitialData = async () => {
      setPageLoading(true);
      setGeneralError("");

      try {
        const servicesResponse = await servicesApi.list({ limit: 100 });
        const initialCustomerId = Number(searchParams.get("customer_id"));

        let initialServiceIds: string[] = [];

        if (initialCustomerId > 0) {
          const customerResponse = await contactsApi.show(initialCustomerId);
          const initialCustomer = customerResponse.data.customer;
          initialServiceIds = customerResponse.data.serviceIds.map(String);

          setCustomer(initialCustomer);
          setForm((previous) => ({
            ...previous,
            customer_id: String(initialCustomerId),
            service_ids: initialServiceIds,
            national_code: initialCustomer.national_code || "",
            postal_code: initialCustomer.postal_code || "",
            address: initialCustomer.address || "",
          }));
        }

        setServices(servicesResponse.data);
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : "دریافت اطلاعات اولیه پرونده انجام نشد.";
        setGeneralError(message);
        toast.error(message);
      } finally {
        setPageLoading(false);
      }
    };

    void loadInitialData();
  }, [searchParams, toast]);

  const updateField = <K extends keyof CaseFormState>(
    key: K,
    value: CaseFormState[K],
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setGeneralError("");
  };

  const handleCustomerChange = (selectedCustomer: CustomerLookup) => {
    const selectedServiceIds = (selectedCustomer.services || []).map(
      (service) => String(service.id),
    );

    setCustomer(selectedCustomer);
    setForm((previous) => ({
      ...previous,
      customer_id: String(selectedCustomer.id),
      service_ids: selectedServiceIds,
      national_code: selectedCustomer.national_code || previous.national_code,
      postal_code: selectedCustomer.postal_code || previous.postal_code,
      address: selectedCustomer.address || previous.address,
    }));

    setErrors((previous) => ({
      ...previous,
      customer_id: undefined,
      service_ids: undefined,
    }));
    setGeneralError("");
  };

  const serviceOptions = useMemo(
    () =>
      services.map((service) => ({
        label: service.name,
        value: String(service.id),
        description: service.personnel
          ? `پرسنل: ${service.personnel.full_name} • ${service.personnel.phone}`
          : "بدون پرسنل",
        disabled:
          !service.is_active && !form.service_ids.includes(String(service.id)),
      })),
    [services, form.service_ids],
  );

  const validateForm = () => {
    return validateFields(form, {
      customer_id: [required("انتخاب مشتری الزامی است.")],
    });
  };

  const save = async (status: CustomerCaseStatus, confirmed = false) => {
    setGeneralError("");

    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      toast.error("انتخاب مشتری الزامی است.");
      return;
    }

    if (status === "final" && !confirmed) {
      setFinalizeConfirmOpen(true);
      return;
    }

    setLoading(true);

    try {
      const response = await casesApi.create(buildCasePayload(form, status));
      toast.success(
        status === "final"
          ? "پرونده با موفقیت نهایی شد."
          : "پرونده به‌صورت موقت ذخیره شد.",
      );
      navigate(`/cases/${response.data.id}`, { replace: true });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "ثبت پرونده انجام نشد.";
      setGeneralError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void save("draft");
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
            <h1 className="text-base font-bold text-gray-900 dark:text-white">
              افزودن پرونده
            </h1>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              فقط انتخاب مشتری الزامی است؛ خدمات و سایر اطلاعات اختیاری هستند.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/cases")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            <ArrowRight size={17} />
            بازگشت
          </button>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="space-y-4">
        <CaseForm
          form={form}
          errors={errors}
          customer={customer}
          serviceOptions={serviceOptions}
          disabled={loading}
          onChange={updateField}
          onCustomerChange={handleCustomerChange}
        />

        {generalError && (
          <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-right text-xs text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
            {generalError}
          </div>
        )}

        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f] sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={() => navigate("/cases")}
            disabled={loading}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            انصراف
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-[#2563eb] transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-900/50 dark:bg-blue-500/10 dark:text-blue-300"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            ثبت موقت
          </button>

          <button
            type="button"
            onClick={() => void save("final")}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Lock size={17} />
            )}
            ثبت نهایی
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={finalizeConfirmOpen}
        title="ثبت نهایی پرونده"
        message="پس از ثبت نهایی، این پرونده دیگر قابل ویرایش یا حذف نیست. ثبت نهایی انجام شود؟"
        confirmText="ثبت نهایی"
        cancelText="انصراف"
        variant="warning"
        loading={loading}
        onCancel={() => {
          if (!loading) setFinalizeConfirmOpen(false);
        }}
        onConfirm={() => void save("final", true)}
      />
    </main>
  );
}
