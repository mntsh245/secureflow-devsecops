import { cn } from "./cn";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md";
}

export function Logo({
  className,
  showWordmark = true,
  size = "md",
}: LogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sf-primary via-sf-secondary to-sf-accent text-sf-primary-fg shadow-sf-card",
          iconSize,
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={size === "sm" ? "h-4 w-4" : "h-4.5 w-4.5"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={cn(
            "font-semibold tracking-tight text-sf-text",
            size === "sm" ? "text-base" : "text-lg",
          )}
        >
          SecureFlow
        </span>
      )}
    </span>
  );
}
