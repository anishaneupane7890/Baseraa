import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "icon";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-primary hover:bg-primary-hover text-on-primary border border-transparent",
  secondary:
    "bg-transparent hover:bg-surface-secondary text-ink border border-outline",
  ghost:
    "bg-transparent hover:bg-surface-secondary text-ink-secondary hover:text-ink border border-transparent",
  danger:
    "bg-status-rejected-bg hover:opacity-90 text-status-rejected border border-status-rejected/30",
  icon:
    "bg-surface-card hover:bg-surface-secondary text-ink border border-outline",
};

const sizeClasses: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px] rounded-[8px] gap-1.5",
  md: "h-10 px-4 text-[14px] rounded-[10px] gap-2",
  lg: "h-11 px-6 text-[14px] rounded-[10px] gap-2",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      type = "button",
      ...rest
    },
    ref,
  ) => {
    const iconSize = variant === "icon" ? "h-10 w-10 p-0 rounded-[10px]" : sizeClasses[size];
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variantClasses[variant]} ${iconSize} ${className}`}
        {...rest}
      >
        {loading && (
          <span
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
