import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "info" | "success" | "warning" | "danger";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const variantClasses: Record<ToastVariant, string> = {
  info: "border-sf-info/30 bg-sf-surface text-sf-text",
  success: "border-sf-success/30 bg-sf-surface text-sf-text",
  warning: "border-sf-warning/30 bg-sf-surface text-sf-text",
  danger: "border-sf-danger/30 bg-sf-surface text-sf-text",
};

const iconClasses: Record<ToastVariant, string> = {
  info: "text-sf-info",
  success: "text-sf-success",
  warning: "text-sf-warning",
  danger: "text-sf-danger",
};

let nextToastId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = nextToastId++;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast],
  );

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((item) => {
          const Icon =
            item.variant === "success"
              ? CheckCircle2
              : item.variant === "info"
                ? Info
                : AlertCircle;
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border p-3.5 shadow-sf-pop ${variantClasses[item.variant]}`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${iconClasses[item.variant]}`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-sf-text">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-xs text-sf-text-muted">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(item.id)}
                className="rounded p-0.5 text-sf-text-muted transition hover:bg-sf-bg-subtle hover:text-sf-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
