import { AlertTriangle, Loader2, X } from "lucide-react";
import { cn } from "../../lib/utils";

type ConfirmDialogVariant = "danger" | "warning" | "info";

type ConfirmDialogProps = {
  open: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  variant?: ConfirmDialogVariant;
  onConfirm: () => void;
  onCancel: () => void;
};

function getVariantClasses(variant: ConfirmDialogVariant) {
  switch (variant) {
    case "danger":
      return {
        iconWrapper:
          "bg-red-500/10 text-red-600 dark:bg-red-900/20 dark:text-red-400",
        confirmButton:
          "bg-red-600 text-white hover:bg-red-700 shadow-red-500/20",
      };

    case "warning":
      return {
        iconWrapper:
          "bg-yellow-500/10 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400",
        confirmButton:
          "bg-yellow-600 text-white hover:bg-yellow-700 shadow-yellow-500/20",
      };

    case "info":
    default:
      return {
        iconWrapper:
          "bg-blue-500/10 text-[#3b82f6] dark:bg-blue-900/20 dark:text-blue-400",
        confirmButton:
          "bg-[#3b82f6] text-white hover:bg-[#2563eb] shadow-blue-500/20",
      };
  }
}

export default function ConfirmDialog({
  open,
  title = "تایید عملیات",
  message = "آیا از انجام این عملیات مطمئن هستید؟",
  confirmText = "تایید",
  cancelText = "انصراف",
  loading = false,
  variant = "danger",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  const classes = getVariantClasses(variant);

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => {
          if (!loading) onCancel();
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-[#1e1e1e] dark:bg-[#111]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-5 dark:border-[#1e1e1e]">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                classes.iconWrapper,
              )}
            >
              <AlertTriangle size={22} />
            </div>

            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {title}
              </h2>

              {message && (
                <p className="mt-2 text-sm leading-7 text-gray-600 dark:text-gray-400">
                  {message}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#1a1a1a] dark:hover:text-gray-300"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 p-5">
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={cn(
              "inline-flex min-w-24 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-lg transition disabled:cursor-not-allowed disabled:opacity-60",
              classes.confirmButton,
            )}
          >
            {loading && <Loader2 size={17} className="animate-spin" />}
            {confirmText}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-[#151515]"
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
}
