import { formatCountdown, formatDateTime, formatMoney } from "@/lib/format";
import type { BookingReservation } from "@/lib/types";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { IconCheckCircle, IconClock } from "@/components/ui/Icons";

interface StageDef {
  key: string;
  label: string;
  done: boolean;
  failed: boolean;
  active: boolean;
}

export function getEscrowStages(b: BookingReservation): StageDef[] {
  const feeFailed = b.transferStatus === "failed";
  const feeVerified = b.transferStatus === "verified" || b.transferStatus === "refunded";
  const sellerRejected = b.sellerStatus === "rejected";
  const sellerApproved = b.sellerStatus === "approved";
  const fullFailed = b.fullPaymentStatus === "failed";
  const fullSubmitted =
    b.fullPaymentStatus === "pending" ||
    b.fullPaymentStatus === "verified" ||
    b.fullPaymentStatus === "refunded";
  const fullVerified =
    b.fullPaymentStatus === "verified" || b.fullPaymentStatus === "refunded";
  const transferConfirmed = Boolean(b.sellerTransferConfirmedAt);
  const completed = b.dealStatus === "completed" && Boolean(b.payoutReleasedAt);

  const raw = [
    { key: "fee", label: "Booking Fee Submitted", done: !feeFailed, failed: feeFailed },
    { key: "verify-fee", label: "Fee Verified & Contact Unlocked", done: feeVerified, failed: feeFailed },
    { key: "seller", label: "Seller Approval & Ultimatum", done: sellerApproved, failed: sellerRejected },
    { key: "full-pay", label: "Remaining Balance Submitted", done: fullSubmitted, failed: fullFailed },
    { key: "verify-full", label: "Full Funds Verified", done: fullVerified, failed: fullFailed },
    { key: "transfer", label: "Seller Transfer Confirmed", done: transferConfirmed, failed: false },
    { key: "payout", label: "Payout Released", done: completed, failed: false },
  ];

  const firstPendingIdx = raw.findIndex((s) => !s.done);
  return raw.map((s, idx) => ({
    ...s,
    active: b.dealStatus === "active" && !s.failed && idx === firstPendingIdx,
  }));
}

export function EscrowTimeline({
  booking,
  compact = false,
}: {
  booking: BookingReservation;
  compact?: boolean;
}) {
  const stages = getEscrowStages(booking);
  const countdown =
    booking.dealStatus === "active" &&
    booking.sellerStatus === "approved" &&
    booking.fullPaymentStatus !== "verified"
      ? formatCountdown(booking.ultimatumDeadlineAt)
      : null;

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-outline bg-surface-secondary p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[13px] font-semibold text-ink">
            {booking.referenceCode}
          </span>
          <StatusBadge status={booking.dealStatus} />
          <Badge tone="neutral">Fee: {booking.transferStatus}</Badge>
          {booking.fullPaymentStatus && (
            <Badge tone="neutral">Balance: {booking.fullPaymentStatus}</Badge>
          )}
        </div>
        {countdown && (
          <Badge tone={countdown.isUrgent ? "rejected" : "pending"} mono>
            <IconClock className="h-3 w-3" />
            {countdown.label}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-3">
        <div>
          <span className="text-ink-secondary">Booking Fee</span>
          <p className="font-mono-num font-semibold text-ink">
            {formatMoney(booking.feeAmount, booking.currencyCode)}
          </p>
        </div>
        <div>
          <span className="text-ink-secondary">Remaining Balance</span>
          <p className="font-mono-num font-semibold text-ink">
            {formatMoney(booking.remainingAmount, booking.currencyCode)}
          </p>
        </div>
        <div>
          <span className="text-ink-secondary">Ultimatum Deadline</span>
          <p className="font-mono-num font-medium text-ink">
            {booking.ultimatumDeadlineAt
              ? formatDateTime(booking.ultimatumDeadlineAt)
              : "Awaiting seller"}
          </p>
        </div>
      </div>

      {!compact && (
        <ol className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((stage, i) => (
            <li
              key={stage.key}
              className={`flex items-center gap-2 rounded-[8px] border px-2.5 py-1.5 text-[11px] ${
                stage.failed
                  ? "border-status-rejected/40 bg-status-rejected-bg text-status-rejected font-medium"
                  : stage.done
                    ? "border-status-approved/30 bg-status-approved-bg text-status-approved"
                    : stage.active
                      ? "border-primary/50 bg-olive-tint text-ink font-medium"
                      : "border-outline bg-surface-card text-ink-secondary"
              }`}
            >
              {stage.done && !stage.failed ? (
                <IconCheckCircle className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current font-mono-num text-[10px]">
                  {stage.failed ? "!" : i + 1}
                </span>
              )}
              <span className="truncate">{stage.label}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
