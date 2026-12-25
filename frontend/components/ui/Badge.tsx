import { humanizeEnum } from "@/lib/format";

export type BadgeTone =
  | "neutral"
  | "olive"
  | "approved"
  | "pending"
  | "rejected";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-secondary text-ink-secondary border-outline",
  olive: "bg-olive-tint text-ink border-primary/30",
  approved: "bg-status-approved-bg text-status-approved border-status-approved/30",
  pending: "bg-status-pending-bg text-status-pending border-status-pending/30",
  rejected: "bg-status-rejected-bg text-status-rejected border-status-rejected/30",
};

export function Badge({
  children,
  tone = "neutral",
  mono = false,
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  mono?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium whitespace-nowrap ${
        mono ? "font-mono-num" : ""
      } ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

const statusToneMap: Record<string, BadgeTone> = {
  approved: "approved",
  available: "approved",
  verified: "approved",
  completed: "approved",
  published: "approved",
  pending: "pending",
  reserved: "pending",
  active: "olive",
  draft: "neutral",
  sold: "neutral",
  rented: "neutral",
  refunded: "olive",
  rejected: "rejected",
  failed: "rejected",
  expired: "rejected",
  cancelled: "neutral",
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const tone = statusToneMap[status] ?? "neutral";
  return <Badge tone={tone}>{label ?? humanizeEnum(status)}</Badge>;
}
