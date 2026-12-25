"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import {
  appointmentsApi,
  escrowApi,
  propertiesApi,
} from "@/lib/api/endpoints";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatMoney, formatTimeSlot } from "@/lib/format";
import { usePaginatedData } from "@/lib/hooks/useAsyncData";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import type {
  AppointmentStatus,
  AvailabilityStatus,
  EscrowDealStatus,
  EscrowReservationSummary,
  ModerationStatus,
  Property,
} from "@/lib/types";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AuthGuard } from "@/components/features/AuthGuard";
import { EscrowTimeline } from "@/components/features/EscrowTimeline";
import { PropertyFormModal } from "@/components/features/PropertyFormModal";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Alert,
  Card,
  EmptyState,
  Pagination,
  Skeleton,
} from "@/components/ui/Feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { IconEdit, IconPlus, IconTrash } from "@/components/ui/Icons";

function defaultUltimatumValue(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function SellerWorkspaceContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [modFilter, setModFilter] = useState<"" | ModerationStatus>("");
  const [availFilter, setAvailFilter] = useState<"" | AvailabilityStatus>("");
  const [bookingFilter, setBookingFilter] = useState<"" | EscrowDealStatus>("");
  const [apptFilter, setApptFilter] = useState<"" | AppointmentStatus>("");

  const wantsNewListing = sp.get("new") === "1";
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);
  const modalOpen = formOpen || wantsNewListing;
  const activeEditing = formOpen ? editing : null;

  // Seller ultimatum approval modal
  const [approveTarget, setApproveTarget] =
    useState<EscrowReservationSummary | null>(null);
  const [ultimatumLocal, setUltimatumLocal] = useState(defaultUltimatumValue);
  const [deciding, setDeciding] = useState(false);

  // Seller confirm transfer modal
  const [transferTarget, setTransferTarget] =
    useState<EscrowReservationSummary | null>(null);
  const [transferNote, setTransferNote] = useState("");
  const [confirming, setConfirming] = useState(false);

  const enabled = Boolean(user);

  const fetchListings = useCallback(
    (page: number) =>
      propertiesApi.mine({
        moderationStatus: modFilter || undefined,
        availabilityStatus: availFilter || undefined,
        page,
        pageSize: 10,
      }),
    [modFilter, availFilter],
  );
  const fetchBookings = useCallback(
    (page: number) =>
      escrowApi.listSeller({
        dealStatus: bookingFilter || undefined,
        page,
        pageSize: 5,
      }),
    [bookingFilter],
  );
  const fetchAppointments = useCallback(
    (page: number) =>
      appointmentsApi.listSeller({
        status: apptFilter || undefined,
        page,
        pageSize: 10,
      }),
    [apptFilter],
  );

  const listings = usePaginatedData({
    fetcher: fetchListings,
    filterKey: `${modFilter}|${availFilter}`,
    enabled,
    errorMessage: "Failed to load your listings.",
  });
  const bookings = usePaginatedData({
    fetcher: fetchBookings,
    filterKey: bookingFilter,
    enabled,
    errorMessage: "Failed to load incoming escrow reservations.",
  });
  const appointments = usePaginatedData({
    fetcher: fetchAppointments,
    filterKey: apptFilter,
    enabled,
    errorMessage: "Failed to load incoming site-visit requests.",
  });

  const loading = listings.loading || bookings.loading || appointments.loading;
  const error = listings.error || bookings.error || appointments.error;

  const reloadAll = async () => {
    await Promise.all([
      listings.reload(),
      bookings.reload(),
      appointments.reload(),
    ]);
  };

  const handleDeleteListing = async (id: string) => {
    if (!window.confirm("Remove this listing from Baseraa?")) return;
    try {
      await propertiesApi.remove(id);
      toast.success("Listing removed.");
      await reloadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleApptDecision = async (id: string, status: "approved" | "rejected") => {
    try {
      await appointmentsApi.decide(id, status);
      toast.success(`Appointment ${status}.`);
      await appointments.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleApproveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget) return;
    const parsedDate = new Date(ultimatumLocal);
    if (!ultimatumLocal || Number.isNaN(parsedDate.getTime())) {
      toast.error("Please select a valid ultimatum deadline.");
      return;
    }
    if (parsedDate.getTime() <= Date.now()) {
      toast.error("Ultimatum deadline must be in the future.");
      return;
    }
    setDeciding(true);
    try {
      await escrowApi.sellerDecision(approveTarget.reservation.id, {
        decision: "approved",
        ultimatumDeadlineAt: parsedDate.toISOString(),
      });
      toast.success("Reservation approved with ultimatum deadline.");
      setApproveTarget(null);
      await reloadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setDeciding(false);
    }
  };

  const handleRejectBooking = async (id: string) => {
    try {
      await escrowApi.sellerDecision(id, { decision: "rejected" });
      toast.success("Reservation rejected.");
      await reloadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Rejection failed.");
    }
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget) return;
    setConfirming(true);
    try {
      await escrowApi.confirmTransfer(
        transferTarget.reservation.id,
        transferNote.trim() || undefined,
      );
      toast.success(
        "Transfer confirmed! Admin can now release the full payout.",
      );
      setTransferTarget(null);
      setTransferNote("");
      await reloadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Confirmation failed.");
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {error && <Alert tone="error" message={error} />}

      {/* 1. Owned Listings */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold text-ink">
            Owned Listings ({listings.total})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter listings by moderation status"
              value={modFilter}
              onChange={(e) => setModFilter(e.target.value as "" | ModerationStatus)}
              className="h-9 w-auto min-w-[140px] text-[13px]"
            >
              <option value="">All Moderation</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </Select>
            <Select
              aria-label="Filter listings by availability"
              value={availFilter}
              onChange={(e) =>
                setAvailFilter(e.target.value as "" | AvailabilityStatus)
              }
              className="h-9 w-auto min-w-[140px] text-[13px]"
            >
              <option value="">All Availability</option>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Sold</option>
              <option value="rented">Rented</option>
            </Select>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <IconPlus className="h-4 w-4" />
              Add Property
            </Button>
          </div>
        </div>

        {listings.items.length > 0 ? (
          <div className={listings.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-surface-secondary text-[12px] text-ink-secondary">
                  <tr>
                    <th className="px-5 py-3 font-medium">Listing</th>
                    <th className="px-5 py-3 font-medium">Price</th>
                    <th className="px-5 py-3 font-medium">Moderation</th>
                    <th className="px-5 py-3 font-medium">Availability</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {listings.items.map(({ property: p }) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3">
                        <Link
                          href={`/properties/${p.slug}`}
                          className="font-medium text-ink hover:text-primary"
                        >
                          {p.title}
                        </Link>
                        <p className="font-mono-num text-[11px] text-ink-secondary">
                          {p.listingCode} · {CATEGORY_LABELS[p.category]} · {p.city}
                        </p>
                      </td>
                      <td className="px-5 py-3 font-mono-num text-ink">
                        {formatMoney(p.price, p.currencyCode)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={p.moderationStatus} />
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={p.availabilityStatus} />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditing(p);
                              setFormOpen(true);
                            }}
                          >
                            <IconEdit className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            aria-label={`Delete ${p.title}`}
                            onClick={() => void handleDeleteListing(p.id)}
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Pagination
              page={listings.page}
              totalPages={listings.totalPages}
              onPageChange={listings.setPage}
            />
          </div>
        ) : (
          <EmptyState
            title={
              modFilter || availFilter
                ? "No listings match these filters"
                : "You haven't listed any properties yet"
            }
            description={
              modFilter || availFilter
                ? "Try clearing the moderation or availability filters."
                : "Add a home, land parcel, or apartment to start receiving site-visit requests and escrow reservations."
            }
            action={
              modFilter || availFilter ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setModFilter("");
                    setAvailFilter("");
                  }}
                >
                  Clear Filters
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <IconPlus className="h-4 w-4" />
                  Create First Listing
                </Button>
              )
            }
          />
        )}
      </section>

      {/* 2. Incoming Escrow Bookings */}
      <section id="requests" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold text-ink">
            Incoming Escrow Reservations ({bookings.total})
          </h2>
          <Select
            aria-label="Filter incoming reservations by deal status"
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
                const canDecide =
                  b.dealStatus === "active" &&
                  b.transferStatus === "verified" &&
                  b.sellerStatus === "pending";
                const canConfirmTransfer =
                  b.dealStatus === "active" &&
                  b.fullPaymentStatus === "verified" &&
                  !b.sellerTransferConfirmedAt;

                return (
                  <Card key={b.id} className="flex flex-col gap-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-[17px] font-semibold text-ink">
                          {item.property.title}
                        </h3>
                        <p className="text-[12px] text-ink-secondary">
                          Buyer: {item.buyer.fullName} ({item.buyer.accountCode})
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {canDecide && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => {
                                setApproveTarget(item);
                                setUltimatumLocal(defaultUltimatumValue());
                              }}
                            >
                              Approve &amp; Set Ultimatum
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => void handleRejectBooking(b.id)}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                        {canConfirmTransfer && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setTransferTarget(item);
                              setTransferNote("");
                            }}
                          >
                            Confirm Property Transfer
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
            title="No incoming escrow bookings"
            description={
              bookingFilter
                ? "Try clearing the deal status filter."
                : "When a buyer transfers a booking fee into Baseraa escrow, it appears here for your approval after admin verification."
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

      {/* 3. Incoming Appointment Requests */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold text-ink">
            Incoming Site-Visit Requests ({appointments.total})
          </h2>
          <Select
            aria-label="Filter incoming visits by status"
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
                    <th className="px-5 py-3 font-medium">Requester</th>
                    <th className="px-5 py-3 font-medium">Preferred Slot</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {appointments.items.map(({ appointment: a, property }) => (
                    <tr key={a.id}>
                      <td className="px-5 py-3 font-medium text-ink">
                        {property.title}
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-ink">{a.requesterName}</p>
                        <p className="text-[12px] text-ink-secondary">
                          {a.requesterContact}
                        </p>
                      </td>
                      <td className="px-5 py-3 font-mono-num text-ink">
                        {a.preferredDate} · {formatTimeSlot(a.slotStart, a.slotEnd)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-5 py-3">
                        {a.status === "pending" && (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => void handleApptDecision(a.id, "approved")}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => void handleApptDecision(a.id, "rejected")}
                            >
                              Reject
                            </Button>
                          </div>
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
            title="No incoming visit requests"
            description={
              apptFilter
                ? "Try clearing the appointment status filter."
                : "Buyers can request site visits directly from your listing detail pages."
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

      {/* Property Create/Edit Modal */}
      {modalOpen && (
        <PropertyFormModal
          key={activeEditing?.id ?? "new"}
          open={modalOpen}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
            if (wantsNewListing) {
              router.replace("/dashboard/seller");
            }
          }}
          editing={activeEditing}
          onSuccess={() => void listings.reload()}
        />
      )}

      {/* Seller Approve with Ultimatum Modal */}
      <Modal
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title="Approve Reservation & Set Ultimatum"
        description="The property will be marked reserved. The buyer must pay the remaining balance before this deadline."
      >
        <form onSubmit={handleApproveBooking} className="flex flex-col gap-4">
          <Field label="Ultimatum Deadline" htmlFor="ultimatum-dt" required>
            <Input
              id="ultimatum-dt"
              type="datetime-local"
              required
              value={ultimatumLocal}
              onChange={(e) => setUltimatumLocal(e.target.value)}
              className="font-mono-num"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setApproveTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={deciding}>
              Approve Reservation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Seller Confirm Transfer Modal */}
      <Modal
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        title="Confirm Property Transfer"
        description="Confirm that ownership or tenancy transfer is complete so Baseraa Admin can release the full payout."
      >
        <form onSubmit={handleConfirmTransfer} className="flex flex-col gap-4">
          <Field label="Transfer Note / Deed Reference (optional)" htmlFor="tx-note">
            <Textarea
              id="tx-note"
              rows={3}
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
              placeholder="e.g. Land deed registered at Malpot office ref #4512"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTransferTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={confirming}>
              Confirm Transfer Complete
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function SellerDashboardPage() {
  return (
    <DashboardShell
      title="Seller Workspace"
      subtitle="Create and manage property listings, approve visits, and handle escrow transfer ultimatums."
    >
      <AuthGuard>
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <SellerWorkspaceContent />
        </Suspense>
      </AuthGuard>
    </DashboardShell>
  );
}
