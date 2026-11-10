import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, Save } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import CaseForm, {
  buildCasePayload,
  emptyCaseForm,
  type CaseFormState,
} from "../../components/cases/CaseForm";
import { useToast } from "../../components/ui/ToastProvider";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import {
  casesApi,
  servicesApi,
  type CustomerLookup,
  type Service,
} from "../../lib/api-client";
import {
  hasErrors,
  required,
  validateFields,
  type ValidationErrors,
} from "../../lib/validation";

function stringValue(value: string | number | null | undefined) {
  return value === null || value === undefined ? "" : String(value);
}

export default function CaseEditPage() {
  const params = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const caseId = Number(params.id);

  const [form, setForm] = useState<CaseFormState>({ ...emptyCaseForm });
  const [customer, setCustomer] = useState<CustomerLookup | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [errors, setErrors] = useState<ValidationErrors<CaseFormState>>({});
  const [pageLoading, setPageLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [finalizeConfirmOpen, setFinalizeConfirmOpen] = useState(false);

  useEffect(() => {
    const loadCase = async () => {
      if (!caseId || Number.isNaN(caseId)) {
        const message = "شناسه پرونده معتبر نیست.";
        setGeneralError(message);
        toast.error(message);
        setPageLoading(false);
        return;
      }

      setPageLoading(true);
      setGeneralError("");

      try {
        const [caseResponse, servicesResponse] = await Promise.all([
          casesApi.show(caseId),
          servicesApi.list({ limit: 100 }),
        ]);

        const item = caseResponse.data;

        if (item.status === "final") {
          toast.error("پرونده نهایی قابل ویرایش نیست.");
          navigate(`/cases/${caseId}`, { replace: true });
          return;
        }

        const selectedServiceIds = item.service_ids.map(String);

        setCustomer(item.customer);
        setForm({
          customer_id: String(item.customer_id),
          service_ids: selectedServiceIds,
          case_number: stringValue(item.case_number),
          case_date: stringValue(item.case_date),
          admission_type: stringValue(item.admission_type),
          mission_date: stringValue(item.mission_date),
          contact_time: stringValue(item.contact_time),
          action_time: stringValue(item.action_time),
          subscription_code: stringValue(item.subscription_code),
          caller_name: stringValue(item.caller_name),
          mission_type: stringValue(item.mission_type),
          shift: stringValue(item.shift),
          admission_responsible: stringValue(item.admission_responsible),
          national_code: stringValue(item.national_code),
          postal_code: stringValue(item.postal_code),
          address: stringValue(item.address),
          gender: stringValue(item.gender),
          age: stringValue(item.age),
          medical_history: stringValue(item.medical_history),
          vehicle: stringValue(item.vehicle),
          start_km: stringValue(item.start_km),
          end_km: stringValue(item.end_km),
          driver_name: stringValue(item.driver_name),
          doctor_name: stringValue(item.doctor_name),
          nurse_name: stringValue(item.nurse_name),
          mission_report: stringValue(item.mission_report),
          equipment_materials: stringValue(item.equipment_materials),
          final_amount: stringValue(item.final_amount),
          remaining_amount: stringValue(item.remaining_amount),
          discount: stringValue(item.discount),
          received_amount: stringValue(item.received_amount),
          other_costs: stringValue(item.other_costs),
          receipt_type: stringValue(item.receipt_type),
          total_amount: stringValue(item.total_amount),
          payment_method: stringValue(item.payment_method),
          mission_end_time: stringValue(item.mission_end_time),
          mission_end_date: stringValue(item.mission_end_date),
          doctor_recommendations: stringValue(item.doctor_recommendations),
          receiver_after_mission: stringValue(item.receiver_after_mission),
        });

        setServices(servicesResponse.data);
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : "دریافت اطلاعات پرونده انجام نشد.";
        setGeneralError(message);
        toast.error(message);
      } finally {
        setPageLoading(false);
      }
    };

    void loadCase();
  }, [caseId, navigate, toast]);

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

  const save = async (finalizeAfterSave: boolean, confirmed = false) => {
    setGeneralError("");

    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      toast.error("انتخاب مشتری الزامی است.");
      return;
    }

    if (finalizeAfterSave && !confirmed) {
      setFinalizeConfirmOpen(true);
      return;
    }

    setLoading(true);

    try {
      await casesApi.update(caseId, buildCasePayload(form));

      if (finalizeAfterSave) {
        await casesApi.finalize(caseId);
        toast.success("تغییرات ذخیره و پرونده نهایی شد.");
      } else {
        toast.success("پرونده موقت با موفقیت ذخیره شد.");
      }

      navigate(`/cases/${caseId}`, { replace: true });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "ذخیره پرونده انجام نشد.";
      setGeneralError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void save(false);
  };

  if (pageLoading) {
    return (
      <main className="flex min-h-[400px] items-center justify-center p-4 sm:p-6">
        <Loader2 className="h-7 w-7 animate-spin text-[#3b82f6]" />
      </main>
    );
  }

  if (generalError && !customer) {
    return (
      <main className="p-4 sm:p-6">
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
          {generalError}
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900 dark:text-white">
              ویرایش پرونده موقت
            </h1>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              تا قبل از ثبت نهایی می‌توانید اطلاعات، مشتری و خدمات پرونده را
              تغییر دهید.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/cases/${caseId}`)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            <ArrowRight size={17} />
            بازگشت
          </button>
        </div>
      </section>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/10 dark:text-amber-300">
        این پرونده هنوز موقت است. با «ثبت نهایی» پرونده قفل می‌شود و دیگر امکان
        ویرایش یا حذف آن وجود ندارد.
      </div>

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
            onClick={() => navigate(`/cases/${caseId}`)}
            disabled={loading}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300"
          >
            انصراف
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-[#2563eb] transition hover:bg-blue-100 disabled:opacity-60 dark:border-blue-900/50 dark:bg-blue-500/10 dark:text-blue-300"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            ذخیره موقت
          </button>

          <button
            type="button"
            onClick={() => void save(true)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#2563eb] disabled:opacity-60"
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
        onConfirm={() => void save(true, true)}
      />
    </main>
  );
}
