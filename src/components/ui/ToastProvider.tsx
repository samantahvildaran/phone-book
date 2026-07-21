import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "../../lib/utils";

type ToastType = "success" | "error" | "warning" | "info" | "loading";

type Toast = {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
};

type ToastInput = Omit<Toast, "id">;

type ToastContextValue = {
  toast: (input: ToastInput) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  loading: (message: string, title?: string) => string;
  dismiss: (id: string) => void;
  clear: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getToastIcon(type: ToastType) {
  switch (type) {
    case "success":
      return <CheckCircle2 size={20} />;
    case "error":
      return <XCircle size={20} />;
    case "warning":
      return <AlertTriangle size={20} />;
    case "loading":
      return <Loader2 size={20} className="animate-spin" />;
    case "info":
    default:
      return <Info size={20} />;
  }
}

function getToastClass(type: ToastType) {
  switch (type) {
    case "success":
      return "border-green-200 bg-green-50 text-green-700 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300";
    case "error":
      return "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300";
    case "warning":
      return "border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-900/50 dark:bg-yellow-900/20 dark:text-yellow-300";
    case "loading":
      return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-900/20 dark:text-blue-300";
    case "info":
    default:
      return "border-gray-200 bg-white text-gray-700 dark:border-[#1e1e1e] dark:bg-[#111] dark:text-gray-200";
  }
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = createId();

      const item: Toast = {
        id,
        type: input.type,
        title: input.title,
        message: input.message,
        duration: input.duration ?? (input.type === "loading" ? 0 : 4000),
      };

      setItems((prev) => [item, ...prev]);

      if (item.duration && item.duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, item.duration);
      }

      return id;
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      success: (message, title) => toast({ type: "success", message, title }),
      error: (message, title) => toast({ type: "error", message, title }),
      warning: (message, title) => toast({ type: "warning", message, title }),
      info: (message, title) => toast({ type: "info", message, title }),
      loading: (message, title) =>
        toast({ type: "loading", message, title, duration: 0 }),
      dismiss,
      clear,
    }),
    [toast, dismiss, clear],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div className="fixed left-4 top-4 z-[9999] flex w-[calc(100vw-32px)] max-w-sm flex-col gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 shadow-xl backdrop-blur-md transition-all",
              getToastClass(item.type),
            )}
          >
            <div className="mt-0.5 shrink-0">{getToastIcon(item.type)}</div>

            <div className="min-w-0 flex-1">
              {item.title && (
                <div className="mb-1 text-sm font-bold">{item.title}</div>
              )}

              <div className="text-xs leading-6">{item.message}</div>
            </div>

            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="shrink-0 rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast باید داخل ToastProvider استفاده شود.");
  }

  return context;
}
