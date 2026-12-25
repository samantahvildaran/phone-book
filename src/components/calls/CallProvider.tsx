import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Loader2, PhoneCall, PhoneIncoming, RefreshCw, X } from "lucide-react";
import {
  contactsApi,
  voipApi,
  type Contact,
  type IncomingCallData,
} from "../../lib/api-client";
import MultiSelect from "../ui/MultiSelect";
import { useServiceSearch, serviceOption } from "../../hooks/useCatalogSearch";
import Textarea from "../ui/Textarea";
import TextInput from "../ui/TextInput";
import RadioGroup, { customerGenderOptions } from "../ui/RadioGroup";
import { useToast } from "../ui/ToastProvider";

type CallContextValue = {
  startCall: (number: string, label?: string) => void;
  incoming: IncomingCallData | null;
  dismissIncoming: () => void;
  acceptIncoming: () => void;
};

const CallContext = createContext<CallContextValue | null>(null);

export function useCall() {
  const context = useContext(CallContext);
  if (!context) throw new Error("useCall must be used inside CallProvider");
  return context;
}

function toPersianDigits(value: string | number) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function fullName(contact?: Contact | null) {
  if (!contact) return "";
  return (
    contact.full_name ||
    [contact.first_name, contact.last_name].filter(Boolean).join(" ")
  );
}

function customerTypeLabel(type?: string | null) {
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
      return "عادی";
  }
}

export default function CallProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [incoming, setIncoming] = useState<IncomingCallData | null>(null);
  const [outgoing, setOutgoing] = useState<{
    number: string;
    label: string;
  } | null>(null);
  const [extension, setExtension] = useState(
    () => localStorage.getItem("voip_extension") || "",
  );
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "">("male");
  const [description, setDescription] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const serviceSearch = useServiceSearch(selectedServiceIds, Boolean(incoming), true);
  const { loading: servicesLoading, error: servicesError, setSearch: setServiceSearch, reload: loadServices } = serviceSearch;
  const serviceOptions = serviceSearch.items.map((service) => serviceOption(service, selectedServiceIds, "description"));
  const retainedServiceOptions = serviceSearch.selected.map((service) => serviceOption(service, selectedServiceIds, "description"));
  const [loading, setLoading] = useState(false);
  const lastCallRef = useRef("");
  const seenCallsRef = useRef(new Set<string>());

  const startCall = useCallback((number: string, label = "") => {
    const normalized = number.replace(/[^\d+*#]/g, "");
    if (!normalized) return;
    setOutgoing({ number: normalized, label: label || normalized });
  }, []);

  const resetIncomingForm = useCallback(() => {
    setFirstName("");
    setLastName("");
    setGender("male");
    setDescription("");
    setSelectedServiceIds([]);
    setServiceSearch("");
  }, [setServiceSearch]);

  const dismissIncoming = useCallback(() => {
    setIncoming(null);
    resetIncomingForm();
  }, [resetIncomingForm]);

  const acceptIncoming = useCallback(() => {
    if (!incoming) return;
    startCall(incoming.number, fullName(incoming.customer) || incoming.number);
  }, [incoming, startCall]);

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const response = await voipApi.incoming(lastCallRef.current);
        const call = response.data;
        if (!stopped && call) {
          const key = call.unique_id || call.number;
          lastCallRef.current = key;
          if (!seenCallsRef.current.has(key)) {
            seenCallsRef.current.add(key);
            if (seenCallsRef.current.size > 200) {
              const oldest = seenCallsRef.current.values().next().value;
              if (oldest !== undefined) seenCallsRef.current.delete(oldest);
            }
            setIncoming(call);
            resetIncomingForm();
            loadServices();
          }
        }
      } catch {
      } finally {
        if (!stopped) timer = window.setTimeout(poll, 1000);
      }
    };

    void poll();
    return () => {
      stopped = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [loadServices, resetIncomingForm]);

  const placeCall = async () => {
    if (!outgoing) return;
    if (!/^\d+$/.test(extension)) {
      toast.error("داخلی خود را فقط با عدد وارد کنید.");
      return;
    }

    setLoading(true);
    try {
      localStorage.setItem("voip_extension", extension);
      const response = await voipApi.call({
        to: outgoing.number,
        from: extension,
      });
      toast.success(response.message);
      window.setTimeout(() => setOutgoing(null), 1200);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "برقراری تماس انجام نشد.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const saveUnknownCustomer = async () => {
    if (!incoming || !firstName.trim()) {
      toast.error("نام مشتری الزامی است.");
      return;
    }

    if (description.trim().length > 5000) {
      toast.error("توضیحات نباید بیشتر از ۵۰۰۰ کاراکتر باشد.");
      return;
    }

    if (selectedServiceIds.length > 50) {
      toast.error("حداکثر ۵۰ خدمت قابل انتخاب است.");
      return;
    }

    setLoading(true);
    try {
      const response = await contactsApi.quickCreate({
        first_name: firstName,
        last_name: lastName,
        gender: gender || null,
        mobile: incoming.number,
        description,
        service_ids: selectedServiceIds.map(Number),
      });

      setIncoming((call) =>
        call ? { ...call, customer: response.data } : call,
      );
      toast.success(response.message || "اطلاعات مشتری ثبت شد.");
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "ثبت مشتری انجام نشد.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const contextValue = useMemo(
    () => ({
      startCall,
      incoming,
      dismissIncoming,
      acceptIncoming,
    }),
    [startCall, incoming, dismissIncoming, acceptIncoming],
  );

  return (
    <CallContext.Provider value={contextValue}>
      {children}

      {incoming && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="incoming-call-title"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-[#222] dark:bg-[#0f0f0f]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 animate-pulse items-center justify-center rounded-full bg-emerald-500 text-white">
                  <PhoneIncoming size={22} />
                </div>
                <div className="min-w-0">
                  <div
                    id="incoming-call-title"
                    className="text-sm font-bold text-emerald-600"
                  >
                    تماس ورودی
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 truncate font-sans text-2xl font-extrabold tracking-[0.08em] text-gray-900 tabular-nums dark:text-white"
                    title={incoming.number}
                  >
                    {toPersianDigits(incoming.number)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissIncoming}
                aria-label="بستن پنجره تماس ورودی"
                className="shrink-0 rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-gray-500/10 dark:hover:bg-[#222]"
              >
                <X size={18} />
              </button>
            </div>

            {incoming.customer ? (
              <div className="mt-5 rounded-2xl bg-gray-50 p-4 dark:bg-[#171717]">
                <div className="text-xs text-gray-500">مشتری</div>
                <div className="mt-1 font-bold">
                  {fullName(incoming.customer)}
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  {customerTypeLabel(incoming.customer.customer_type)}
                </div>
                {incoming.customer.address && (
                  <div className="mt-2 text-xs text-gray-500">
                    {incoming.customer.address}
                  </div>
                )}

                <MultiSelect
                  label="خدمات تماس"
                  value={selectedServiceIds}
                  options={serviceOptions}
                  selectedOptions={retainedServiceOptions}
                  onSearchChange={setServiceSearch}
                  filterLocally={false}
                  emptyText={servicesError || "خدمتی با این عبارت پیدا نشد."}
                  onChange={setSelectedServiceIds}
                  placeholder="انتخاب یک یا چند خدمت"
                  searchPlaceholder="نام خدمت را جستجو کنید..."
                  helper="برای ثبت درخواست، یک یا چند خدمت را انتخاب کنید."
                  loading={servicesLoading}
                  disabled={loading}
                />

                <button
                  type="button"
                  onClick={async () => {
                    if (!incoming.customer || selectedServiceIds.length === 0) {
                      toast.error("حداقل یک خدمت را انتخاب کنید.");
                      return;
                    }

                    setLoading(true);
                    try {
                      const response = await contactsApi.storeCallServices(
                        incoming.customer.id,
                        {
                          mobile: incoming.number,
                          incoming_call_id: incoming.unique_id,
                          service_ids: selectedServiceIds.map(Number),
                        },
                      );
                      setIncoming((call) =>
                        call ? { ...call, customer: response.data } : call,
                      );
                      setSelectedServiceIds([]);
                      toast.success(response.message || "خدمت ثبت شد.");
                    } catch (error: unknown) {
                      toast.error(error instanceof Error ? error.message : "ثبت خدمت انجام نشد.");
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading || servicesLoading || selectedServiceIds.length === 0}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
                >
                  ثبت خدمات تماس
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <div className="text-sm font-bold">
                    این شماره در سامانه ثبت نشده است
                  </div>
                  <div className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    اطلاعات مشتری را ثبت کنید. انتخاب خدمات اختیاری است و
                    می‌توانید چند خدمت را هم‌زمان انتخاب کنید.
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <TextInput
                    label="نام"
                    required
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    placeholder="نام مشتری"
                    disabled={loading}
                  />
                  <TextInput
                    label="نام خانوادگی"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    placeholder="نام خانوادگی"
                    disabled={loading}
                  />
                </div>

                <RadioGroup
                  label="جنسیت"
                  value={gender}
                  options={customerGenderOptions}
                  required
                  onChange={(value) =>
                    setGender(value as "male" | "female" | "")
                  }
                />

                <Textarea
                  label="توضیحات و آدرس"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="توضیحات و آدرس مشتری..."
                  helper="اختیاری"
                  rows={3}
                  maxLength={5000}
                  disabled={loading}
                />

                <MultiSelect
                  label="خدمات"
                  value={selectedServiceIds}
                  options={serviceOptions}
                  selectedOptions={retainedServiceOptions}
                  onSearchChange={setServiceSearch}
                  filterLocally={false}
                  emptyText={servicesError || "خدمتی با این عبارت پیدا نشد."}
                  onChange={setSelectedServiceIds}
                  placeholder="انتخاب یک یا چند خدمت (اختیاری)"
                  searchPlaceholder="نام خدمت را جستجو کنید..."
                  helper="اختیاری؛ برای انتخاب چند مورد، هر خدمت را جداگانه انتخاب کنید."
                  loading={servicesLoading}
                  disabled={loading}
                />

                {servicesError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300"
                  >
                    <div>{servicesError}</div>
                    <button
                      type="button"
                      onClick={() => void loadServices()}
                      disabled={servicesLoading || loading}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 px-2.5 py-1.5 font-semibold transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:hover:bg-amber-900/30"
                    >
                      <RefreshCw
                        size={14}
                        className={servicesLoading ? "animate-spin" : ""}
                      />
                      تلاش دوباره
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={saveUnknownCustomer}
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  {selectedServiceIds.length > 0
                    ? "ثبت مشتری و خدمات"
                    : "ثبت مشتری"}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={acceptIncoming}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
            >
              <PhoneCall size={18} />
              تماس با این شماره
            </button>
          </div>
        </div>
      )}

      {outgoing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="outgoing-call-title"
            className="w-full max-w-sm rounded-3xl border border-gray-200 bg-white p-5 text-center shadow-2xl dark:border-[#222] dark:bg-[#0f0f0f]"
          >
            <button
              type="button"
              onClick={() => !loading && setOutgoing(null)}
              aria-label="بستن پنجره تماس"
              className="mr-auto block rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-gray-500/10 dark:hover:bg-[#222]"
            >
              <X size={18} />
            </button>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              {loading ? (
                <Loader2 size={28} className="animate-spin" />
              ) : (
                <PhoneCall size={28} />
              )}
            </div>
            <div
              id="outgoing-call-title"
              className="mt-3 text-sm text-gray-500"
            >
              {loading ? "در حال برقراری تماس..." : "تماس با"}
            </div>
            <div className="mt-1 text-lg font-bold">{outgoing.label}</div>
            <div
              dir="ltr"
              className="mt-1 font-sans text-lg font-bold tracking-[0.08em] text-gray-900 tabular-nums dark:text-white"
              title={outgoing.number}
            >
              {toPersianDigits(outgoing.number)}
            </div>
            <TextInput
              value={extension}
              onChange={(event) =>
                setExtension(event.target.value.replace(/\D/g, ""))
              }
              placeholder="شماره داخلی شما"
              dir="ltr"
              className="mt-4 text-left"
              disabled={loading}
            />
            <button
              type="button"
              onClick={placeCall}
              disabled={loading}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              <PhoneCall size={18} />
              تماس
            </button>
          </div>
        </div>
      )}
    </CallContext.Provider>
  );
}
