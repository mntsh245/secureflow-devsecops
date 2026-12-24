import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export type BadgeVariant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted";

const badgeStyles: Record<BadgeVariant, string> = {
  default: "bg-sf-bg-subtle text-sf-text-secondary border-sf-border",
  primary: "bg-sf-accent-soft text-sf-accent-soft-text border-sf-primary/20",
  success: "bg-sf-success-soft text-sf-success-text border-sf-success/20",
  warning: "bg-sf-warning-soft text-sf-warning-text border-sf-warning/20",
  danger: "bg-sf-danger-soft text-sf-danger-text border-sf-danger/20",
  info: "bg-sf-info-soft text-sf-info-text border-sf-info/20",
  muted: "bg-sf-bg-subtle text-sf-text-muted border-sf-border",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

export function Badge({
  variant = "default",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        badgeStyles[variant],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-current opacity-85"
        />
      )}
      {children}
    </span>
  );
}
