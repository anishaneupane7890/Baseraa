"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import {
  appointmentsApi,
  escrowApi,
  mortgageApi,
  wishlistsApi,
} from "@/lib/api/endpoints";
import { formatDate, formatMoney, formatTimeSlot } from "@/lib/format";
import { usePaginatedData } from "@/lib/hooks/useAsyncData";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import type {
  AppointmentStatus,
  EscrowDealStatus,
  EscrowReservationSummary,
} from "@/lib/types";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AuthGuard } from "@/components/features/AuthGuard";
import { EscrowTimeline } from "@/components/features/EscrowTimeline";
import { PropertyCard } from "@/components/features/PropertyCard";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Alert,
  Card,
  EmptyState,
  Pagination,
  Skeleton,
} from "@/components/ui/Feedback";
import { Field, Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { IconTrash } from "@/components/ui/Icons";

function BuyerWorkspaceContent() {
  const { user, refreshWishlistCount } = useAuth();
  const toast = useToast();

  const [bookingFilter, setBookingFilter] = useState<"" | EscrowDealStatus>("");
  const [apptFilter, setApptFilter] = useState<"" | AppointmentStatus>("");

  // Full payment modal
  const [payTarget, setPayTarget] = useState<EscrowReservationSummary | null>(null);
  const [paymentRef, setPaymentRef] = useState("");
  const [paying, setPaying] = useState(false);

  const enabled = Boolean(user);

  const fetchWishlist = useCallback(
    (page: number) => wishlistsApi.list({ page, pageSize: 6 }),
    [],
  );
  const fetchBookings = useCallback(
    (page: number) =>
      escrowApi.listBuyer({
        dealStatus: bookingFilter || undefined,
        page,
        pageSize: 5,
      }),
    [bookingFilter],
  );
  const fetchAppointments = useCallback(
    (page: number) =>
      appointmentsApi.listBuyer({
        status: apptFilter || undefined,
        page,
        pageSize: 10,
      }),
    [apptFilter],
  );
  const fetchMortgages = useCallback(
    (page: number) => mortgageApi.listMine({ page, pageSize: 6 }),
    [],
  );

  const wishlist = usePaginatedData({
    fetcher: fetchWishlist,
    enabled,
    errorMessage: "Failed to load saved wishlist.",
  });
  const bookings = usePaginatedData({
    fetcher: fetchBookings,
    filterKey: bookingFilter,
    enabled,
    errorMessage: "Failed to load escrow reservations.",
  });
  const appointments = usePaginatedData({
    fetcher: fetchAppointments,
    filterKey: apptFilter,
    enabled,
    errorMessage: "Failed to load appointments.",
  });
  const mortgages = usePaginatedData({
    fetcher: fetchMortgages,
    enabled,
    errorMessage: "Failed to load saved mortgages.",
  });

  const loading =
    wishlist.loading ||
    bookings.loading ||
    appointments.loading ||
    mortgages.loading;
  const error =
    wishlist.error || bookings.error || appointments.error || mortgages.error;

  const handleCancelBooking = async (id: string) => {
    try {
      await escrowApi.cancel(id);
      toast.success("Booking reservation cancelled.");
      await bookings.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cancel failed.");
    }
  };

  const handleSubmitFullPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setPaying(true);
    try {
      await escrowApi.submitFullPayment(payTarget.reservation.id, paymentRef.trim());
      toast.success(
        "Full payment reference submitted. Awaiting admin verification.",
      );
      setPayTarget(null);
      setPaymentRef("");
      await bookings.reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit full payment.",
      );
    } finally {
      setPaying(false);
    }
  };

  const handleCancelAppt = async (id: string) => {
    try {
      await appointmentsApi.cancel(id);
      toast.success("Appointment cancelled.");
      await appointments.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cancel failed.");
    }
  };

  const handleDeleteMortgage = async (id: string) => {
    try {
      await mortgageApi.remove(id);
      toast.success("Saved mortgage removed.");
      await mortgages.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {error && <Alert tone="error" message={error} />}

      {/* 1. Saved Wishlist */}
      <section id="wishlist" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[22px] font-semibold text-ink">
            Saved Wishlist ({wishlist.total})
          </h2>
          <Link
            href="/properties"
            className="text-[13px] font-medium text-primary hover:underline"
          >
            Browse more →
          </Link>
        </div>
        {wishlist.items.length > 0 ? (
          <div className={wishlist.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {wishlist.items.map((item) => (
                <PropertyCard
                  key={item.property.id}
                  property={item.property}
                  primaryMedia={item.primaryMedia}
                  initialWishlisted
                  onWishlistChange={(_, saved) => {
                    if (!saved) {
                      void refreshWishlistCount();
                      void wishlist.reload();
                    }
                  }}
                />
              ))}
            </div>
            <Pagination
              page={wishlist.page}
              totalPages={wishlist.totalPages}
              onPageChange={wishlist.setPage}
            />
          </div>
        ) : (
          <EmptyState
            title="Your wishlist is empty"
            description="Tap the heart icon on any listing to save it for quick comparison."
          />
        )}
      </section>

      {/* 2. Escrow Booking Reservations */}
      <section id="bookings" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold text-ink">
            Booking Fee Transfers &amp; Escrow ({bookings.total})
          </h2>
          <Select
            aria-label="Filter reservations by deal status"
            value={bookingFilter}
            onChange={(e) => setBookingFilter(e.target.value as "" | EscrowDealStatus)}
            className="h-9 w-auto min-w-[150px] text-[13px]"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
        {bookings.items.length > 0 ? (
          <div className={bookings.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
            <div className="flex flex-col gap-4">
              {bookings.items.map((item) => {
                const b = item.reservation;
                const canCancel =
                  b.dealStatus === "active" && b.sellerStatus === "pending";
                const canPayBalance =
                  b.dealStatus === "active" &&
                  b.transferStatus === "verified" &&
                  b.sellerStatus === "approved" &&
                  (b.fullPaymentStatus === null ||
                    b.fullPaymentStatus === "failed");

                return (
                  <Card key={b.id} className="flex flex-col gap-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <Link
                          href={`/properties/${item.property.slug}`}
                          className="font-display text-[18px] font-semibold text-ink hover:text-primary"
                        >
                          {item.property.title}
                        </Link>
                        <p className="text-[12px] text-ink-secondary">
                          Seller: {item.seller.fullName} ({item.seller.accountCode})
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {canPayBalance && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPayTarget(item);
                              setPaymentRef("");
                            }}
                          >
                            Submit Full Payment
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => void handleCancelBooking(b.id)}
                          >
                            Cancel Reservation
                          </Button>
                        )}
                      </div>
                    </div>
                    <EscrowTimeline booking={b} />
                  </Card>
                );
              })}
            </div>
            <Pagination
              page={bookings.page}
              totalPages={bookings.totalPages}
              onPageChange={bookings.setPage}
            />
          </div>
        ) : (
          <EmptyState
            title="No escrow reservations found"
            description={
              bookingFilter
                ? "Try clearing the deal status filter."
                : "Reserve a listing by transferring its booking fee into Baseraa escrow to unlock direct owner contact."
            }
            action={
              bookingFilter ? (
                <Button variant="secondary" onClick={() => setBookingFilter("")}>
                  Clear Filter
                </Button>
              ) : undefined
            }
          />
        )}
      </section>

      {/* 3. Scheduled Site-Visit Appointments */}
      <section id="appointments" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold text-ink">
            Scheduled Owner Appointments ({appointments.total})
          </h2>
          <Select
            aria-label="Filter appointments by status"
            value={apptFilter}
            onChange={(e) => setApptFilter(e.target.value as "" | AppointmentStatus)}
            className="h-9 w-auto min-w-[150px] text-[13px]"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
        {appointments.items.length > 0 ? (
          <div className={appointments.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-surface-secondary text-[12px] text-ink-secondary">
                  <tr>
                    <th className="px-5 py-3 font-medium">Property</th>
                    <th className="px-5 py-3 font-medium">Date &amp; Slot</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {appointments.items.map(({ appointment: a, property }) => (
                    <tr key={a.id}>
                      <td className="px-5 py-3">
                        <Link
                          href={`/properties/${property.slug}`}
                          className="font-medium text-ink hover:text-primary"
                        >
                          {property.title}
                        </Link>
                        <p className="text-[12px] text-ink-secondary">
                          {property.locality}, {property.city}
                        </p>
                      </td>
                      <td className="px-5 py-3 font-mono-num text-ink">
                        {a.preferredDate} · {formatTimeSlot(a.slotStart, a.slotEnd)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        {(a.status === "pending" || a.status === "approved") && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => void handleCancelAppt(a.id)}
                          >
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Pagination
              page={appointments.page}
              totalPages={appointments.totalPages}
              onPageChange={appointments.setPage}
            />
          </div>
        ) : (
          <EmptyState
            title="No site-visit appointments found"
            description={
              apptFilter
                ? "Try clearing the appointment status filter."
                : "Submit an appointment request on any property detail page."
            }
            action={
              apptFilter ? (
                <Button variant="secondary" onClick={() => setApptFilter("")}>
                  Clear Filter
                </Button>
              ) : undefined
            }
          />
        )}
      </section>

      {/* 4. Saved Mortgage Analyses */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[22px] font-semibold text-ink">
            Saved Mortgage Analyses ({mortgages.total})
          </h2>
          <Link
            href="/properties"
            className="text-[13px] font-medium text-primary hover:underline"
          >
            Browse properties →
          </Link>
        </div>
        {mortgages.items.length > 0 ? (
          <div className={mortgages.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {mortgages.items.map(({ analysis, quote }) => (
                <Card key={analysis.id} className="flex flex-col gap-2 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-[16px] font-semibold text-ink">
                      {analysis.label || "Untitled Analysis"}
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Delete saved analysis"
                      onClick={() => void handleDeleteMortgage(analysis.id)}
                    >
                      <IconTrash className="h-4 w-4 text-status-rejected" />
                    </Button>
                  </div>
                  <p className="font-mono-num text-[22px] font-semibold text-primary">
                    {formatMoney(quote.monthlyEmi, quote.currencyCode)}
                    <span className="text-[12px] font-normal text-ink-secondary">
                      {" "}
                      / mo
                    </span>
                  </p>
                  <p className="text-[12px] text-ink-secondary">
                    {formatMoney(analysis.propertyPrice, analysis.currencyCode)} ·{" "}
                    {analysis.annualInterestRate}% · {analysis.loanTenureYears} yrs ·{" "}
                    {formatDate(analysis.createdAt)}
                  </p>
                  {analysis.propertyId && (
                    <Link
                      href={`/properties/${analysis.propertyId}#mortgage-calculator`}
                      className="text-[12px] font-medium text-primary hover:underline"
                    >
                      View property →
                    </Link>
                  )}
                </Card>
              ))}
            </div>
            <Pagination
              page={mortgages.page}
              totalPages={mortgages.totalPages}
              onPageChange={mortgages.setPage}
            />
          </div>
        ) : (
          <EmptyState
            title="No saved mortgage calculations"
            description="Open any property details page to calculate monthly EMI and save your preferred scenarios."
          />
        )}
      </section>

      {/* Submit Full Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Submit Remaining Balance Payment"
        description={
          payTarget
            ? `Transfer ${formatMoney(payTarget.reservation.remainingAmount, payTarget.reservation.currencyCode)} to the Baseraa escrow account before the ultimatum expires.`
            : undefined
        }
      >
        <form onSubmit={handleSubmitFullPayment} className="flex flex-col gap-4">
          <Field
            label="Bank / Transfer Reference Code"
            htmlFor="full-pay-ref"
            required
          >
            <Input
              id="full-pay-ref"
              required
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="e.g. WIRE-2026-99412"
              className="font-mono-num"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPayTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={paying}>
              Submit Reference
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function BuyerDashboardPage() {
  return (
    <DashboardShell
      title="Buyer Workspace"
      subtitle="Wishlist, Baseraa escrow bookings, site visits, and saved financing quotes."
    >
      <AuthGuard>
        <BuyerWorkspaceContent />
      </AuthGuard>
    </DashboardShell>
  );
}
