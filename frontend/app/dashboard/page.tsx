"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { authApi, dashboardsApi, usersApi } from "@/lib/api/endpoints";
import { formatCountdown, formatDateTime, formatMoney } from "@/lib/format";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AuthGuard } from "@/components/features/AuthGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert, Card, Skeleton, StatCard } from "@/components/ui/Feedback";
import { Field, Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { IconArrowRight, IconClock } from "@/components/ui/Icons";

function DashboardOverviewContent() {
  const { user, refreshAuth } = useAuth();
  const toast = useToast();
  const fetchDashboard = useCallback(() => dashboardsApi.me(), []);
  const { data, loading, error } = useAsyncData({
    fetcher: fetchDashboard,
    enabled: Boolean(user),
    errorMessage: "Could not load dashboard.",
  });

  const [profileOpen, setProfileOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await usersApi.updateMe({
        fullName: fullName.trim(),
        whatsappNumber: whatsappNumber.trim() || null,
      });
      await refreshAuth();
      toast.success("Profile updated.");
      setProfileOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await authApi.changePassword({
        currentPassword,
        newPassword,
        keepCurrentSession: true,
      });
      toast.success("Password updated.");
      setCurrentPassword("");
      setNewPassword("");
      setPwdOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Password change failed.");
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error || !data) {
    return <Alert tone="error" message={error ?? "Unable to load summary."} />;
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Quick profile actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-outline bg-surface-card p-4">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-secondary">
          <span>Signed in as</span>
          <strong className="font-medium text-ink">{user?.fullName}</strong>
          <Badge tone="olive" mono>
            {user?.accountCode}
          </Badge>
          {user?.isVerified && <Badge tone="approved">Verified Account</Badge>}
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setFullName(user?.fullName ?? "");
              setWhatsappNumber(user?.whatsappNumber ?? "");
              setProfileOpen(true);
            }}
          >
            Edit Profile
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setPwdOpen(true)}>
            Change Password
          </Button>
        </div>
      </div>

      {/* Impending ultimatum alerts */}
      {data.buyer.impendingUltimatums.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[18px] font-semibold text-status-pending">
            Action Required: Upcoming Payment Ultimatums
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.buyer.impendingUltimatums.map((u) => {
              const cd = formatCountdown(u.ultimatumDeadlineAt);
              return (
                <Card
                  key={u.bookingId}
                  className="flex items-center justify-between gap-4 border-status-pending/40 bg-status-pending-bg p-4"
                >
                  <div>
                    <p className="font-mono-num text-[13px] font-semibold text-ink">
                      {u.referenceCode}
                    </p>
                    <p className="text-[12px] text-ink-secondary">
                      Balance: {formatMoney(u.remainingAmount, u.currencyCode)} · Due{" "}
                      {formatDateTime(u.ultimatumDeadlineAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge tone={cd.isUrgent ? "rejected" : "pending"} mono>
                      <IconClock className="h-3 w-3" />
                      {cd.label}
                    </Badge>
                    <Link
                      href="/dashboard/buyer#bookings"
                      className="text-[12px] font-medium text-primary hover:underline"
                    >
                      Pay now →
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Buyer Snapshot */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold text-ink">
            Buyer Activity
          </h2>
          <Link
            href="/dashboard/buyer"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
          >
            Open Buyer Workspace <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Active Bookings" value={data.buyer.activeBookingsCount} />
          <StatCard
            label="Pending Visits"
            value={data.buyer.pendingAppointmentsCount}
            tone="pending"
          />
          <StatCard label="Wishlist Saved" value={data.buyer.wishlistCount} />
          <StatCard
            label="Mortgage Snapshots"
            value={data.buyer.savedMortgageAnalysesCount}
          />
        </div>
      </section>

      {/* Seller Snapshot */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold text-ink">
            Seller Activity
          </h2>
          <Link
            href="/dashboard/seller"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
          >
            Open Seller Workspace <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Total Listings"
            value={data.seller.listingsCounts.total}
          />
          <StatCard
            label="Approved & Live"
            value={data.seller.listingsCounts.approved}
            tone="approved"
          />
          <StatCard
            label="Pending Moderation"
            value={data.seller.listingsCounts.pendingModeration}
            tone="pending"
          />
          <StatCard
            label="Completed Deals"
            value={data.seller.completedDealsCount}
          />
        </div>

        {data.seller.actionRequiredBookings.length > 0 && (
          <Card className="p-5">
            <h3 className="mb-3 font-display text-[16px] font-semibold text-ink">
              Seller Escrow Actions Pending ({data.seller.actionRequiredBookings.length})
            </h3>
            <ul className="divide-y divide-outline">
              {data.seller.actionRequiredBookings.map((item) => (
                <li
                  key={item.booking.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-[13px]"
                >
                  <div>
                    <p className="font-medium text-ink">{item.propertyTitle}</p>
                    <p className="font-mono-num text-[12px] text-ink-secondary">
                      {item.booking.referenceCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone="pending">
                      {item.action === "seller_decision"
                        ? "Approve & set ultimatum"
                        : "Confirm property transfer"}
                    </Badge>
                    <Link
                      href="/dashboard/seller#requests"
                      className="font-medium text-primary hover:underline"
                    >
                      Handle →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      {/* Edit Profile Modal */}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Edit Profile"
        description="Your WhatsApp number stays hidden from buyers until their booking fee is verified."
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <Field label="Full Name" htmlFor="prof-name" required>
            <Input
              id="prof-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field
            label="WhatsApp Number"
            htmlFor="prof-wa"
            hint="E.164 format, e.g. +9779800000000"
          >
            <Input
              id="prof-wa"
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="font-mono-num"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setProfileOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingProfile}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        open={pwdOpen}
        onClose={() => setPwdOpen(false)}
        title="Change Password"
      >
        <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
          <Field label="Current Password" htmlFor="pwd-curr" required>
            <Input
              id="pwd-curr"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </Field>
          <Field label="New Password" htmlFor="pwd-new" required>
            <Input
              id="pwd-new"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPwdOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingPwd}>
              Update Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DashboardShell
      title="Workspace Overview"
      subtitle="Manage buying reservations, site visits, and your own property listings from one account."
    >
      <AuthGuard>
        <DashboardOverviewContent />
      </AuthGuard>
    </DashboardShell>
  );
}
