import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./Button";
import { cn } from "./cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-sf-bg-subtle", className)}
    />
  );
}

export function LoadingState({
  label = "Loading...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-sf-border bg-sf-surface px-6 py-12 text-center",
        className,
      )}
    >
      <Loader2 className="h-6 w-6 animate-spin text-sf-primary" />
      <p className="text-sm text-sf-text-muted">{label}</p>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  description,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-sf-danger/25 bg-sf-surface px-6 py-12 text-center",
        className,
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sf-danger-soft text-sf-danger">
        <AlertCircle className="h-5 w-5" />
      </span>
      <div className="max-w-md space-y-1">
        <h3 className="text-sm font-semibold text-sf-text">{title}</h3>
        {description && (
          <p className="text-sm text-sf-text-muted">{description}</p>
        )}
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={onRetry}
        >
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-sf-border-strong bg-sf-surface px-6 py-12 text-center",
        className,
      )}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-sf-accent-soft text-sf-accent-soft-text">
        {icon}
      </span>
      <div className="max-w-md space-y-1">
        <h3 className="text-sm font-semibold text-sf-text">{title}</h3>
        <p className="text-sm text-sf-text-muted">{description}</p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
