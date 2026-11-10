import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Edit3,
  Eye,
  Loader2,
  MessageSquare,
  PhoneCall,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  contactsApi,
  normalizeSmsMobile,
  smsApi,
  type Contact,
  type ContactsMeta,
} from "../lib/api-client";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import TextInput from "../components/ui/TextInput";
import Textarea from "../components/ui/Textarea";
import RadioGroup, { customerGenderOptions } from "../components/ui/RadioGroup";
import { useToast } from "../components/ui/ToastProvider";
import { useCall } from "../components/calls/CallProvider";

function getFullName(contact: Contact) {
  if (contact.full_name?.trim()) {
    return contact.full_name.trim();
  }

  return [contact.first_name, contact.last_name].filter(Boolean).join(" ");
}

/**
 * Quick-create numbers are dial-ready for Asterisk: 9 (outbound access) + 09xxxxxxxxx.
 * Never drop this access prefix while saving a customer; SMS strips it separately.
 */
function normalizeCustomerMobileInput(value: string) {
  const digits = value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\s\-()]/g, "");

  if (/^909[0-9]{9}$/.test(digits)) return digits;
  if (/^09[0-9]{9}$/.test(digits)) return `9${digits}`;
  if (/^9[0-9]{9}$/.test(digits)) return `90${digits}`;

  return digits;
}

function isValidMobile(value: string) {
  return /^909[0-9]{9}$/.test(normalizeCustomerMobileInput(value));
}

function normalizePhone(value?: string | null) {
  if (!value) return "";
  return value.replace(/[^\d+]/g, "").trim();
}

type QuickErrors = {
  name: string;
  mobile: string;
  general: string;
};

const emptyQuickErrors: QuickErrors = {
  name: "",
  mobile: "",
  general: "",
};

export default function ContactsListPage() {
  const toast = useToast();
  const { startCall } = useCall();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [meta, setMeta] = useState<ContactsMeta | null>(null);

  const [search, setSearch] = useState("");
  const [serverSearch, setServerSearch] = useState("");

  const [page, setPage] = useState(1);
  const [limit] = useState(30);

  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [error, setError] = useState("");

  const [quickName, setQuickName] = useState("");
  const [quickMobile, setQuickMobile] = useState("");
  const [quickGender, setQuickGender] = useState<"male" | "female" | "">("male");
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickErrors, setQuickErrors] = useState<QuickErrors>(emptyQuickErrors);

  const [smsContact, setSmsContact] = useState<Contact | null>(null);
  const [smsMessage, setSmsMessage] = useState("");
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsError, setSmsError] = useState("");
  const [smsSuccess, setSmsSuccess] = useState("");
  const [smsConfirmOpen, setSmsConfirmOpen] = useState(false);

  const loadContacts = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await contactsApi.list({
        search: serverSearch,
        page,
        limit,
      });

      setContacts(response.data || []);
      setMeta(response.meta || null);
    } catch (err: any) {
      const message = err?.message || "خطا در دریافت مشتریان";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverSearch, page]);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return contacts;

    return contacts.filter((item) => {
      const fullName = getFullName(item).toLowerCase();

      return (
        fullName.includes(q) ||
        item.first_name?.toLowerCase().includes(q) ||
        item.last_name?.toLowerCase().includes(q) ||
        item.mobile?.toLowerCase().includes(q) ||
        item.phone?.toLowerCase().includes(q) ||
        item.company?.toLowerCase().includes(q) ||
        item.email?.toLowerCase().includes(q) ||
        item.acquaintance_type?.toLowerCase().includes(q) ||
        item.address?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
      );
    });
  }, [contacts, search]);

  const handleServerSearch = () => {
    setPage(1);
    setServerSearch(search.trim());
  };

  const handleClearSearch = () => {
    setSearch("");
    setServerSearch("");
    setPage(1);
  };

  const validateQuickCreate = () => {
    const errors: QuickErrors = {
      name: "",
      mobile: "",
      general: "",
    };

    const name = quickName.trim();
    const mobile = normalizeCustomerMobileInput(quickMobile);

    if (!name) {
      errors.name = "نام مشتری الزامی است.";
    }

    if (!mobile) {
      errors.mobile = "شماره همراه الزامی است.";
    } else if (!isValidMobile(mobile)) {
      errors.mobile = "شماره همراه معتبر نیست. مثال شماره با پیش‌شماره Asterisk: 909120000000";
    }

    setQuickErrors(errors);

    return !errors.name && !errors.mobile;
  };

  const handleQuickCreate = async (event: FormEvent) => {
    event.preventDefault();

    const isValid = validateQuickCreate();

    if (!isValid) {
      toast.error("لطفاً خطاهای فرم را بررسی کنید.");
      return;
    }

    setQuickLoading(true);

    try {
      await contactsApi.quickCreate({
        first_name: quickName.trim(),
        mobile: normalizeCustomerMobileInput(quickMobile),
        gender: quickGender || null,
      });

      toast.success("مشتری با موفقیت ثبت شد.");

      setQuickName("");
      setQuickMobile("");
      setQuickGender("male");
      setQuickErrors(emptyQuickErrors);
      setPage(1);

      await loadContacts();
    } catch (err: any) {
      const message = err?.message || "ثبت سریع مشتری انجام نشد.";

      setQuickErrors({
        name: "",
        mobile: "",
        general: message,
      });

      toast.error(message);
    } finally {
      setQuickLoading(false);
    }
  };

  const openDeleteDialog = (contact: Contact) => {
    setDeleteTarget(contact);
  };

  const closeDeleteDialog = () => {
    if (deletingId) return;
    setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setDeletingId(deleteTarget.id);

    try {
      await contactsApi.remove(deleteTarget.id);

      setContacts((prev) => prev.filter((item) => item.id !== deleteTarget.id));

      toast.success("مشتری با موفقیت حذف شد.");
      setDeleteTarget(null);
    } catch (err: any) {
      const message = err?.message || "حذف مشتری انجام نشد.";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  const openSmsModal = (contact: Contact) => {
    setSmsContact(contact);
    setSmsMessage("");
    setSmsError("");
    setSmsSuccess("");
    setSmsConfirmOpen(false);
  };

  const closeSmsModal = () => {
    if (smsLoading) return;

    setSmsContact(null);
    setSmsMessage("");
    setSmsError("");
    setSmsSuccess("");
    setSmsConfirmOpen(false);
  };

  const requestSendSmsConfirm = () => {
    setSmsError("");
    setSmsSuccess("");

    if (!smsContact) return;

    if (!smsContact.mobile) {
      setSmsError("شماره همراه مشتری موجود نیست.");
      toast.error("شماره همراه مشتری موجود نیست.");
      return;
    }

    const mobile = normalizeSmsMobile(smsContact.mobile);

    if (!/^09[0-9]{9}$/.test(mobile)) {
      setSmsError("شماره همراه مشتری معتبر نیست.");
      toast.error("شماره همراه مشتری معتبر نیست.");
      return;
    }

    if (!smsMessage.trim()) {
      setSmsError("متن پیامک الزامی است.");
      toast.error("متن پیامک الزامی است.");
      return;
    }

    setSmsConfirmOpen(true);
  };

  const confirmSendSms = async () => {
    setSmsError("");
    setSmsSuccess("");

    if (!smsContact) return;

    if (!smsContact.mobile) {
      setSmsError("شماره همراه مشتری موجود نیست.");
      toast.error("شماره همراه مشتری موجود نیست.");
      setSmsConfirmOpen(false);
      return;
    }

    const mobile = normalizeSmsMobile(smsContact.mobile);

    if (!/^09[0-9]{9}$/.test(mobile)) {
      setSmsError("شماره همراه مشتری معتبر نیست.");
      toast.error("شماره همراه مشتری معتبر نیست.");
      setSmsConfirmOpen(false);
      return;
    }

    if (!smsMessage.trim()) {
      setSmsError("متن پیامک الزامی است.");
      toast.error("متن پیامک الزامی است.");
      setSmsConfirmOpen(false);
      return;
    }

    setSmsLoading(true);

    try {
      await smsApi.send({
        customer_id: smsContact.id,
        mobile,
        message: smsMessage.trim(),
      });

      setSmsSuccess("پیامک با موفقیت ارسال شد.");
      toast.success("پیامک با موفقیت ارسال شد.");

      setSmsMessage("");
      setSmsConfirmOpen(false);
    } catch (err: any) {
      const message = err?.message || "ارسال پیامک انجام نشد.";

      setSmsError(message);
      toast.error(message);
    } finally {
      setSmsLoading(false);
    }
  };

  const handleCall = (contact: Contact) => {
    const number = normalizePhone(contact.mobile || contact.phone);

    if (!number) {
      toast.error("شماره‌ای برای تماس این مشتری ثبت نشده است.");
      return;
    }

    startCall(number, getFullName(contact) || number);

    toast.success(`در حال تماس با ${getFullName(contact) || number}`);
  };

  return (
    <>
      <main className="max-w-svw space-y-4 overflow-x-hidden p-4 sm:p-6">
        <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-base font-bold text-gray-900 dark:text-white">
                مشتریان
              </h1>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                مدیریت و مشاهده مشتریان
              </p>
            </div>

            <Link
              to="/contacts/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#2563eb]"
            >
              <Plus size={17} />
              افزودن مشتری
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="mb-3 flex items-center gap-2">
            <Zap size={18} className="text-[#3b82f6]" />

            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              ثبت سریع مشتری
            </h2>
          </div>

          <form
            noValidate
            onSubmit={handleQuickCreate}
            className="grid items-start gap-3 md:grid-cols-[1fr_1fr_auto]"
          >
            <TextInput
              value={quickName}
              onChange={(event) => {
                setQuickName(event.target.value);
                setQuickErrors((prev) => ({
                  ...prev,
                  name: "",
                  general: "",
                }));
              }}
              placeholder="نام مشتری"
              disabled={quickLoading}
              error={quickErrors.name || undefined}
            />

            <TextInput
              value={quickMobile}
              onChange={(event) => {
                setQuickMobile(event.target.value);
                setQuickErrors((prev) => ({
                  ...prev,
                  mobile: "",
                  general: "",
                }));
              }}
              placeholder="شماره همراه"
              dir="ltr"
              className="text-left"
              disabled={quickLoading}
              error={quickErrors.mobile || undefined}
            />

            <RadioGroup
              label="جنسیت"
              value={quickGender}
              options={customerGenderOptions}
              required
              onChange={(value) =>
                setQuickGender(value as "male" | "female" | "")
              }
              className="md:col-span-2"
            />

            <button
              type="submit"
              disabled={quickLoading}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#22c55e] px-4 text-sm font-semibold text-white transition hover:bg-[#16a34a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {quickLoading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Plus size={17} />
              )}
              ثبت
            </button>
          </form>

          {quickErrors.general && (
            <div className="mt-3 rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
              {quickErrors.general}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <div className="flex flex-col gap-3 md:flex-row">
            <TextInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleServerSearch();
                }
              }}
              placeholder="جستجو براساس نام، شماره همراه، شماره ثابت..."
              rightIcon={<Search size={18} />}
              containerClassName="flex-1"
              disabled={loading}
            />

            <button
              type="button"
              onClick={handleServerSearch}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search size={17} />
              جستجو
            </button>

            <button
              type="button"
              onClick={handleClearSearch}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
            >
              <RefreshCw size={17} />
              پاک کردن
            </button>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          {loading ? (
            <div className="flex h-52 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
            </div>
          ) : error ? (
            <div className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
              مشتری‌ای یافت نشد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1220px] text-right">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">نام</th>
                    <th className="px-4 py-3 font-semibold">موبایل</th>
                    <th className="px-4 py-3 font-semibold">تلفن</th>
                    <th className="px-4 py-3 font-semibold">شرکت</th>
                    <th className="px-4 py-3 font-semibold">نوع آشنایی</th>
                    <th className="px-4 py-3 font-semibold">نوع خدمات</th>
                    <th className="px-4 py-3 font-semibold">عملیات</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 text-sm dark:divide-[#1e1e1e]/50">
                  {filteredContacts.map((contact) => (
                    <tr
                      key={contact.id}
                      className="transition hover:bg-gray-50 dark:hover:bg-[#111]"
                    >
                      <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                        {getFullName(contact) || "-"}
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        <span dir="ltr">{contact.mobile || "-"}</span>
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {contact.phone ? (
                          <span dir="ltr">{contact.phone}</span>
                        ) : (
                          "-"
                        )}
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {contact.company || "-"}
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {contact.acquaintance_type || "-"}
                      </td>

                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {contact.service?.name || "-"}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCall(contact)}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
                            title="تماس"
                          >
                            <PhoneCall size={17} />
                          </button>

                          <Link
                            to={`/contacts/${contact.id}`}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
                            title="جزئیات مشتری"
                          >
                            <Eye size={17} />
                          </Link>

                          <Link
                            to={`/contacts/${contact.id}/edit`}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-[#3b82f6] transition hover:bg-blue-50 dark:hover:bg-blue-900/20"
                            title="ویرایش"
                          >
                            <Edit3 size={17} />
                          </Link>

                          <button
                            type="button"
                            onClick={() => openSmsModal(contact)}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-violet-600 transition hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-900/20"
                            title="ارسال پیامک"
                          >
                            <MessageSquare size={17} />
                          </button>

                          <button
                            type="button"
                            disabled={deletingId === contact.id}
                            onClick={() => openDeleteDialog(contact)}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-900/20"
                            title="حذف"
                          >
                            {deletingId === contact.id ? (
                              <Loader2 size={17} className="animate-spin" />
                            ) : (
                              <Trash2 size={17} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.lastPage > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs dark:border-[#1e1e1e]/50">
              <div className="text-gray-500 dark:text-gray-400">
                صفحه {meta.currentPage} از {meta.lastPage} - مجموع {meta.total}{" "}
                مشتری
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                  className="rounded-lg border border-gray-200 px-3 py-2 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#1e1e1e]/50 dark:text-gray-300 dark:hover:bg-[#151515]"
                >
                  قبلی
                </button>

                <button
                  type="button"
                  disabled={page >= meta.lastPage || loading}
                  onClick={() =>
                    setPage((prev) => Math.min(prev + 1, meta.lastPage))
                  }
                  className="rounded-lg border border-gray-200 px-3 py-2 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#1e1e1e]/50 dark:text-gray-300 dark:hover:bg-[#151515]"
                >
                  بعدی
                </button>
              </div>
            </div>
          )}
        </section>

        {smsContact && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-[#1e1e1e] dark:bg-[#0f0f0f]">
              <div className="flex items-center justify-between border-b border-gray-100 p-4 dark:border-[#1e1e1e]">
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    ارسال پیامک
                  </h3>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    مشتری: {getFullName(smsContact) || "-"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeSmsModal}
                  disabled={smsLoading}
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-60 dark:hover:bg-[#151515]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 p-4">
                <TextInput
                  label="شماره همراه"
                  value={normalizeSmsMobile(smsContact.mobile || "")}
                  readOnly
                  dir="ltr"
                  className="bg-gray-100 text-left dark:bg-[#0a0a0a]"
                />

                <Textarea
                  label="متن پیامک"
                  value={smsMessage}
                  onChange={(event) => {
                    setSmsMessage(event.target.value);
                    setSmsError("");
                    setSmsSuccess("");
                  }}
                  placeholder="متن پیامک را وارد کنید..."
                  rows={5}
                  disabled={smsLoading}
                  error={smsError && !smsMessage.trim() ? smsError : undefined}
                />

                {smsError && (
                  <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                    {smsError}
                  </div>
                )}

                {smsSuccess && (
                  <div className="rounded-xl border border-green-100 bg-green-50 p-3 text-xs text-green-600 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-400">
                    {smsSuccess}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-gray-100 p-4 dark:border-[#1e1e1e]">
                <button
                  type="button"
                  onClick={closeSmsModal}
                  disabled={smsLoading}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
                >
                  بستن
                </button>

                <button
                  type="button"
                  onClick={requestSendSmsConfirm}
                  disabled={smsLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {smsLoading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Send size={17} />
                  )}
                  ارسال پیامک
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف مشتری"
        message={
          deleteTarget
            ? `آیا از حذف مشتری «${getFullName(deleteTarget) ||
            deleteTarget.mobile ||
            deleteTarget.id
            }» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
            : ""
        }
        confirmText="حذف مشتری"
        cancelText="انصراف"
        variant="danger"
        loading={Boolean(deletingId)}
        onCancel={closeDeleteDialog}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={smsConfirmOpen}
        title="تایید ارسال پیامک"
        message={
          smsContact
            ? `آیا از ارسال پیامک به «${getFullName(smsContact) || smsContact.mobile || smsContact.id
            }» مطمئن هستید؟`
            : "آیا از ارسال این پیامک مطمئن هستید؟"
        }
        confirmText="ارسال پیامک"
        cancelText="انصراف"
        variant="info"
        loading={smsLoading}
        onCancel={() => {
          if (!smsLoading) setSmsConfirmOpen(false);
        }}
        onConfirm={confirmSendSms}
      />
    </>
  );
}
