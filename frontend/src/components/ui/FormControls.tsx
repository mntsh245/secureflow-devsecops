import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("text-sm font-medium text-sf-text-secondary", className)}
      {...props}
    />
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ hasError = false, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(
        "h-10 w-full rounded-lg border bg-sf-surface px-3 text-sm text-sf-text placeholder:text-sf-text-muted transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        hasError
          ? "border-sf-danger focus-visible:outline-sf-danger"
          : "border-sf-border hover:border-sf-border-strong",
        className,
      )}
      {...props}
    />
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  helperText?: string;
  error?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  helperText,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-sf-danger-text">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-sf-text-muted">{helperText}</p>
      ) : null}
    </div>
  );
}
