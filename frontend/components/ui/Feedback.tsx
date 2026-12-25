import { Button } from "./Button";
import { IconAlertCircle, IconChevronLeft, IconChevronRight } from "./Icons";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[16px] border border-outline bg-surface-card ${className}`}
    >
      {children}
    </div>
  );
}

export function Alert({
  tone = "info",
  title,
  message,
  action,
  className = "",
}: {
  tone?: "info" | "error" | "success" | "warning";
  title?: string;
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const styles = {
    info: "border-primary/30 bg-olive-tint text-ink",
    error: "border-status-rejected/40 bg-status-rejected-bg text-ink",
    success: "border-status-approved/40 bg-status-approved-bg text-ink",
    warning: "border-status-pending/40 bg-status-pending-bg text-ink",
  }[tone];

  const iconColor = {
    info: "text-primary",
    error: "text-status-rejected",
    success: "text-status-approved",
    warning: "text-status-pending",
  }[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-start justify-between gap-3 rounded-[12px] border px-4 py-3 text-[13px] ${styles} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <IconAlertCircle className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
        <div>
          {title && <p className="font-semibold text-ink">{title}</p>}
          <p className="text-ink-secondary">{message}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-outline bg-surface-card px-6 py-14 text-center">
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-olive-tint text-primary">
          {icon}
        </div>
      )}
      <h3 className="font-display text-[18px] font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-[14px] text-ink-secondary">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-[10px] bg-surface-secondary ${className}`}
      aria-hidden="true"
    />
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1.5 pt-4"
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <IconChevronLeft className="w-4 h-4" />
      </Button>
      {pages.map((p) => (
        <Button
          key={p}
          variant={p === page ? "primary" : "secondary"}
          size="sm"
          onClick={() => onPageChange(p)}
          aria-current={p === page ? "page" : undefined}
          className="font-mono-num min-w-9"
        >
          {p}
        </Button>
      ))}
      <Button
        variant="secondary"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        <IconChevronRight className="w-4 h-4" />
      </Button>
    </nav>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "approved" | "pending" | "rejected";
}) {
  const valueColor =
    tone === "approved"
      ? "text-status-approved"
      : tone === "pending"
        ? "text-status-pending"
        : tone === "rejected"
          ? "text-status-rejected"
          : "text-ink";

  return (
    <Card className="p-5 flex flex-col gap-1">
      <span className="text-[12px] font-medium text-ink-secondary">{label}</span>
      <span className={`font-mono-num text-[24px] font-semibold ${valueColor}`}>
        {value}
      </span>
      {hint && <span className="text-[11px] text-ink-secondary">{hint}</span>}
    </Card>
  );
}
