"use client";

import { useCallback, useState } from "react";
import { adminApi, escrowApi, uploadsApi } from "@/lib/api/endpoints";
import { BLOG_CATEGORIES, BLOG_CATEGORY_LABELS } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";
import { useAsyncData, usePaginatedData } from "@/lib/hooks/useAsyncData";
import { useToast } from "@/lib/providers/ToastProvider";
import type {
  BlogCategory,
  BlogPost,
  BlogStatus,
  EscrowDealStatus,
  EscrowReservationSummary,
  EscrowTransferStatus,
  UserRole,
} from "@/lib/types";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AuthGuard } from "@/components/features/AuthGuard";
import { EscrowTimeline } from "@/components/features/EscrowTimeline";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Alert,
  Card,
  EmptyState,
  Pagination,
  Skeleton,
  StatCard,
} from "@/components/ui/Feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import {
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconUpload,
} from "@/components/ui/Icons";

type AdminTab = "moderation" | "escrow" | "users" | "blog";

function AdminConsoleContent() {
  const toast = useToast();
  const [tab, setTab] = useState<AdminTab>("moderation");

  // Moderation filters
  const [modFilter, setModFilter] = useState<"" | "pending" | "approved" | "rejected">("");

  // Escrow filters
  const [escrowDealFilter, setEscrowDealFilter] = useState<"" | EscrowDealStatus>("");
  const [escrowTransferFilter, setEscrowTransferFilter] = useState<"" | EscrowTransferStatus>("");
  const [sweeping, setSweeping] = useState(false);

  // User filters & search
  const [userSearchInput, setUserSearchInput] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"" | UserRole>("");
  const [userVerifiedFilter, setUserVerifiedFilter] = useState<"" | "true" | "false">("");

  // Blog filters & search
  const [blogSearchInput, setBlogSearchInput] = useState("");
  const [blogQuery, setBlogQuery] = useState("");
  const [blogStatusFilter, setBlogStatusFilter] = useState<"" | BlogStatus>("");

  // Payout modal
  const [payoutTarget, setPayoutTarget] =
    useState<EscrowReservationSummary | null>(null);
  const [payoutRef, setPayoutRef] = useState("");
  const [releasing, setReleasing] = useState(false);

  // Blog editor modal
  const [blogModalOpen, setBlogModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [blogTitle, setBlogTitle] = useState("");
  const [blogCategory, setBlogCategory] = useState<BlogCategory>("market_trends");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogContent, setBlogContent] = useState("");
  const [blogCoverUrl, setBlogCoverUrl] = useState("");
  const [blogPublishNow, setBlogPublishNow] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingBlog, setSavingBlog] = useState(false);

  const fetchMetrics = useCallback(() => adminApi.dashboard(), []);
  const fetchQueue = useCallback(
    (page: number) =>
      adminApi.moderationQueue({
        moderationStatus: modFilter || undefined,
        page,
        pageSize: 15,
      }),
    [modFilter],
  );
  const fetchLedger = useCallback(
    (page: number) =>
      adminApi.escrowLedger({
        dealStatus: escrowDealFilter || undefined,
        transferStatus: escrowTransferFilter || undefined,
        page,
        pageSize: 10,
      }),
    [escrowDealFilter, escrowTransferFilter],
  );
  const fetchUsers = useCallback(
    (page: number) =>
      adminApi.listUsers({
        role: userRoleFilter || undefined,
        isVerified:
          userVerifiedFilter === ""
            ? undefined
            : userVerifiedFilter === "true",
        query: userQuery || undefined,
        page,
        pageSize: 15,
      }),
    [userRoleFilter, userVerifiedFilter, userQuery],
  );
  const fetchPosts = useCallback(
    (page: number) =>
      adminApi.listBlogPosts({
        status: blogStatusFilter || undefined,
        query: blogQuery || undefined,
        page,
        pageSize: 15,
      }),
    [blogStatusFilter, blogQuery],
  );

  const metricsState = useAsyncData({
    fetcher: fetchMetrics,
    errorMessage: "Could not load admin metrics.",
  });
  const queue = usePaginatedData({
    fetcher: fetchQueue,
    filterKey: modFilter,
    errorMessage: "Could not load moderation queue.",
  });
  const ledger = usePaginatedData({
    fetcher: fetchLedger,
    filterKey: `${escrowDealFilter}|${escrowTransferFilter}`,
    errorMessage: "Could not load escrow ledger.",
  });
  const users = usePaginatedData({
    fetcher: fetchUsers,
    filterKey: `${userRoleFilter}|${userVerifiedFilter}|${userQuery}`,
    errorMessage: "Could not load users.",
  });
  const posts = usePaginatedData({
    fetcher: fetchPosts,
    filterKey: `${blogStatusFilter}|${blogQuery}`,
    errorMessage: "Could not load blog posts.",
  });

  const loading =
    metricsState.loading ||
    queue.loading ||
    ledger.loading ||
    users.loading ||
    posts.loading;
  const error =
    metricsState.error ||
    queue.error ||
    ledger.error ||
    users.error ||
    posts.error;
  const metrics = metricsState.data;

  const reloadMetrics = metricsState.reload;
  const reloadQueue = queue.reload;
  const reloadLedger = ledger.reload;
  const reloadUsers = users.reload;
  const reloadPosts = posts.reload;

  const loadAll = useCallback(async () => {
    await Promise.all([
      reloadMetrics(),
      reloadQueue(),
      reloadLedger(),
      reloadUsers(),
      reloadPosts(),
    ]);
  }, [reloadMetrics, reloadQueue, reloadLedger, reloadUsers, reloadPosts]);

  const handleModerate = async (id: string, status: "approved" | "rejected") => {
    try {
      await adminApi.moderateListing(id, status);
      toast.success(`Listing ${status}.`);
      await Promise.all([metricsState.reload(), queue.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Moderation failed.");
    }
  };

  const handleToggleTitleVerified = async (id: string, next: boolean) => {
    try {
      await adminApi.setTitleVerified(id, next);
      toast.success(next ? "Title marked verified." : "Title verification removed.");
      await queue.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleTogglePropertyFeatured = async (id: string, next: boolean) => {
    try {
      await adminApi.setPropertyFeatured(id, next);
      toast.success(next ? "Marked featured." : "Removed from featured.");
      await queue.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleSweepExpired = async () => {
    setSweeping(true);
    try {
      const res = await adminApi.sweepExpired();
      toast.success(`Expired ${res.expiredCount} overdue booking(s).`);
      await Promise.all([metricsState.reload(), ledger.reload(), queue.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sweep failed.");
    } finally {
      setSweeping(false);
    }
  };

  const handleVerifyFee = async (id: string, status: "verified" | "failed") => {
    try {
      await escrowApi.verifyFee(id, status);
      toast.success(`Booking fee marked ${status}.`);
      await Promise.all([metricsState.reload(), ledger.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleVerifyFull = async (id: string, status: "verified" | "failed") => {
    try {
      await escrowApi.verifyFullPayment(id, status);
      toast.success(`Full payment marked ${status}.`);
      await Promise.all([metricsState.reload(), ledger.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleRefund = async (id: string) => {
    try {
      await escrowApi.refund(id);
      toast.success("Booking refunded.");
      await Promise.all([metricsState.reload(), ledger.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Refund failed.");
    }
  };

  const handleReleasePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutTarget) return;
    setReleasing(true);
    try {
      await escrowApi.releasePayout(payoutTarget.reservation.id, payoutRef.trim());
      toast.success("Payout released and deal completed!");
      setPayoutTarget(null);
      setPayoutRef("");
      await Promise.all([metricsState.reload(), ledger.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payout failed.");
    } finally {
      setReleasing(false);
    }
  };

  const handleToggleUserVerified = async (id: string, next: boolean) => {
    try {
      await adminApi.setUserVerified(id, next);
      toast.success(next ? "User verified." : "Verification removed.");
      await Promise.all([metricsState.reload(), users.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const openBlogEditor = (post: BlogPost | null) => {
    setEditingPost(post);
    setBlogTitle(post?.title ?? "");
    setBlogCategory(post?.category ?? "market_trends");
    setBlogExcerpt(post?.excerpt ?? "");
    setBlogContent(post?.content ?? "");
    setBlogCoverUrl(post?.coverImageUrl ?? "");
    setBlogPublishNow(post ? post.status === "published" : true);
    setBlogModalOpen(true);
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBlog(true);
    try {
      if (editingPost) {
        await adminApi.updateBlogPost(editingPost.id, {
          title: blogTitle.trim(),
          category: blogCategory,
          excerpt: blogExcerpt.trim(),
          content: blogContent.trim(),
          coverImageUrl: blogCoverUrl.trim() || null,
        });
        toast.success("Article updated.");
      } else {
        await adminApi.createBlogPost({
          title: blogTitle.trim(),
          category: blogCategory,
          excerpt: blogExcerpt.trim(),
          content: blogContent.trim(),
          coverImageUrl: blogCoverUrl.trim() || null,
          status: blogPublishNow ? "published" : "draft",
        });
        toast.success("Article created.");
      }
      setBlogModalOpen(false);
      await Promise.all([metricsState.reload(), posts.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save article.");
    } finally {
      setSavingBlog(false);
    }
  };

  const handleBlogPublishToggle = async (post: BlogPost) => {
    try {
      if (post.status === "published") {
        await adminApi.unpublishBlogPost(post.id);
        toast.success("Reverted to draft.");
      } else {
        await adminApi.publishBlogPost(post.id);
        toast.success("Article published.");
      }
      await Promise.all([metricsState.reload(), posts.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleBlogFeaturedToggle = async (post: BlogPost) => {
    try {
      await adminApi.setBlogFeatured(post.id, !post.isFeatured);
      toast.success(
        !post.isFeatured ? "Marked as featured article." : "Removed featured flag.",
      );
      await posts.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleBlogCoverUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const asset = await uploadsApi.uploadFile(file, "blog");
      setBlogCoverUrl(asset.url);
      toast.success("Cover image uploaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cover upload failed.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleBlogDelete = async (id: string) => {
    if (!window.confirm("Delete this blog post?")) return;
    try {
      await adminApi.deleteBlogPost(id);
      toast.success("Article deleted.");
      await Promise.all([metricsState.reload(), posts.reload()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {error && <Alert tone="error" message={error} />}

      {/* KPI Strip */}
      {metrics && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Pending Moderation"
            value={metrics.properties.pendingModeration}
            hint={`${metrics.properties.totalActive} total active listings`}
            tone="pending"
          />
          <StatCard
            label="Pending Fee Checks"
            value={metrics.escrow.pendingBookingFeeVerification}
            hint={`${metrics.escrow.pendingFullPaymentVerification} full payments pending`}
            tone="pending"
          />
          <StatCard
            label="Awaiting Payout Release"
            value={metrics.escrow.awaitingPayoutRelease}
            hint={`${metrics.escrow.completedDeals} completed deals`}
            tone="approved"
          />
          <StatCard
            label="Active Users"
            value={metrics.users.totalActive}
            hint={`${metrics.users.verifiedUsers} verified · ${metrics.blog.published} live posts`}
          />
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "moderation", label: `Moderation (${queue.total})` },
              { key: "escrow", label: `Escrow Ledger (${ledger.total})` },
              { key: "users", label: `Users (${users.total})` },
              { key: "blog", label: `Market Blog (${posts.total})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-[9px] border px-4 py-2 text-[13px] font-medium cursor-pointer transition-colors ${
                tab === t.key
                  ? "border-primary bg-olive-tint text-ink"
                  : "border-outline text-ink-secondary hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="sm" onClick={() => void loadAll()}>
          <IconRefresh className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* 1. Properties Moderation Queue */}
      {tab === "moderation" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {(["", "pending", "approved", "rejected"] as const).map((st) => (
              <button
                key={st || "all"}
                type="button"
                onClick={() => setModFilter(st)}
                className={`rounded-full border px-3 py-1 text-[12px] font-medium cursor-pointer ${
                  modFilter === st
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline text-ink-secondary hover:text-ink"
                }`}
              >
                {st ? st.charAt(0).toUpperCase() + st.slice(1) : "All"}
              </button>
            ))}
          </div>

          {queue.items.length > 0 ? (
            <div className={queue.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
              <Card className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-surface-secondary text-[12px] text-ink-secondary">
                    <tr>
                      <th className="px-5 py-3 font-medium">Property</th>
                      <th className="px-5 py-3 font-medium">Seller</th>
                      <th className="px-5 py-3 font-medium">Price</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {queue.items.map(({ property: p, seller, mediaCount }) => (
                      <tr key={p.id}>
                        <td className="px-5 py-3">
                          <p className="font-medium text-ink">{p.title}</p>
                          <p className="font-mono-num text-[11px] text-ink-secondary">
                            {p.listingCode} · {p.city} · {mediaCount} media
                          </p>
                        </td>
                        <td className="px-5 py-3">
                          <p className="text-ink">{seller.fullName}</p>
                          <p className="font-mono-num text-[11px] text-ink-secondary">
                            {seller.accountCode}
                          </p>
                        </td>
                        <td className="px-5 py-3 font-mono-num text-ink">
                          {formatMoney(p.price, p.currencyCode)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1">
                            <StatusBadge status={p.moderationStatus} />
                            {p.isTitleVerified && <Badge tone="approved">Title OK</Badge>}
                            {p.isFeatured && <Badge tone="olive">Featured</Badge>}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {p.moderationStatus !== "approved" && (
                              <Button
                                size="sm"
                                onClick={() => void handleModerate(p.id, "approved")}
                              >
                                Approve
                              </Button>
                            )}
                            {p.moderationStatus !== "rejected" && (
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => void handleModerate(p.id, "rejected")}
                              >
                                Reject
                              </Button>
                            )}
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                void handleToggleTitleVerified(p.id, !p.isTitleVerified)
                              }
                            >
                              {p.isTitleVerified ? "Unverify" : "Verify Title"}
                            </Button>
                            {p.moderationStatus === "approved" && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() =>
                                  void handleTogglePropertyFeatured(p.id, !p.isFeatured)
                                }
                              >
                                {p.isFeatured ? "Unfeature" : "Feature"}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
              <Pagination
                page={queue.page}
                totalPages={queue.totalPages}
                onPageChange={queue.setPage}
              />
            </div>
          ) : (
            <EmptyState
              title="Moderation queue is clear"
              description="No properties match this moderation status."
            />
          )}
        </section>
      )}

      {/* 2. Escrow Fee & Payout Ledger */}
      {tab === "escrow" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter escrow by deal status"
                value={escrowDealFilter}
                onChange={(e) =>
                  setEscrowDealFilter(e.target.value as "" | EscrowDealStatus)
                }
                className="h-9 w-auto min-w-[140px] text-[13px]"
              >
                <option value="">All Deals</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="rejected">Rejected</option>
                <option value="expired">Expired</option>
                <option value="cancelled">Cancelled</option>
              </Select>
              <Select
                aria-label="Filter escrow by booking fee status"
                value={escrowTransferFilter}
                onChange={(e) =>
                  setEscrowTransferFilter(
                    e.target.value as "" | EscrowTransferStatus,
                  )
                }
                className="h-9 w-auto min-w-[155px] text-[13px]"
              >
                <option value="">All Fee Statuses</option>
                <option value="pending">Pending Fee</option>
                <option value="verified">Fee Verified</option>
                <option value="failed">Fee Failed</option>
                <option value="refunded">Refunded</option>
              </Select>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={sweeping}
              onClick={() => void handleSweepExpired()}
            >
              Sweep Expired Ultimatums
            </Button>
          </div>

          {ledger.items.length > 0 ? (
            <div className={ledger.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
              <div className="flex flex-col gap-4">
                {ledger.items.map((item) => {
                  const b = item.reservation;
                  const canVerifyFee =
                    b.dealStatus === "active" && b.transferStatus === "pending";
                  const canVerifyFull =
                    b.dealStatus === "active" && b.fullPaymentStatus === "pending";
                  const canRelease =
                    b.dealStatus === "active" &&
                    b.fullPaymentStatus === "verified" &&
                    Boolean(b.sellerTransferConfirmedAt);
                  const canRefund =
                    (b.dealStatus === "rejected" ||
                      b.dealStatus === "expired" ||
                      b.dealStatus === "cancelled") &&
                    (b.transferStatus === "verified" ||
                      b.fullPaymentStatus === "verified");

                  return (
                    <Card key={b.id} className="flex flex-col gap-4 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-[17px] font-semibold text-ink">
                            {item.property.title}
                          </h3>
                          <p className="text-[12px] text-ink-secondary">
                            Buyer: {item.buyer.fullName} ({item.buyer.accountCode}) →
                            Seller: {item.seller.fullName} ({item.seller.accountCode})
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {canVerifyFee && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => void handleVerifyFee(b.id, "verified")}
                              >
                                Verify Fee
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => void handleVerifyFee(b.id, "failed")}
                              >
                                Fail Fee
                              </Button>
                            </>
                          )}
                          {canVerifyFull && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => void handleVerifyFull(b.id, "verified")}
                              >
                                Verify Full Payment
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => void handleVerifyFull(b.id, "failed")}
                              >
                                Fail Full Payment
                              </Button>
                            </>
                          )}
                          {canRelease && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setPayoutTarget(item);
                                setPayoutRef("");
                              }}
                            >
                              Release Payout
                            </Button>
                          )}
                          {canRefund && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void handleRefund(b.id)}
                            >
                              Mark Refunded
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
                page={ledger.page}
                totalPages={ledger.totalPages}
                onPageChange={ledger.setPage}
              />
            </div>
          ) : (
            <EmptyState
              title="No escrow bookings match these filters"
              description={
                escrowDealFilter || escrowTransferFilter
                  ? "Try clearing the deal or fee status filters."
                  : "Booking fee transfers and settlement deals will appear here."
              }
              action={
                escrowDealFilter || escrowTransferFilter ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEscrowDealFilter("");
                      setEscrowTransferFilter("");
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          )}
        </section>
      )}

      {/* 3. Users Directory */}
      {tab === "users" && (
        <section className="flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setUserQuery(userSearchInput.trim());
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative flex min-w-[200px] flex-1 max-w-[320px] items-center">
              <IconSearch className="pointer-events-none absolute left-3 h-4 w-4 text-ink-secondary" />
              <Input
                type="search"
                aria-label="Search users by name, email, or account code"
                value={userSearchInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setUserSearchInput(val);
                  if (val === "" && userQuery !== "") setUserQuery("");
                }}
                placeholder="Search name, email, or code"
                className="h-9 pl-9 text-[13px]"
              />
            </div>
            <Select
              aria-label="Filter users by role"
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value as "" | UserRole)}
              className="h-9 w-auto min-w-[120px] text-[13px]"
            >
              <option value="">All Roles</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </Select>
            <Select
              aria-label="Filter users by verification status"
              value={userVerifiedFilter}
              onChange={(e) =>
                setUserVerifiedFilter(e.target.value as "" | "true" | "false")
              }
              className="h-9 w-auto min-w-[140px] text-[13px]"
            >
              <option value="">All Accounts</option>
              <option value="true">Verified</option>
              <option value="false">Standard</option>
            </Select>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>

          {users.items.length > 0 ? (
            <div className={users.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
              <Card className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-surface-secondary text-[12px] text-ink-secondary">
                    <tr>
                      <th className="px-5 py-3 font-medium">User</th>
                      <th className="px-5 py-3 font-medium">Account Code</th>
                      <th className="px-5 py-3 font-medium">Role</th>
                      <th className="px-5 py-3 font-medium">Verification</th>
                      <th className="px-5 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {users.items.map((u) => (
                      <tr key={u.id}>
                        <td className="px-5 py-3">
                          <p className="font-medium text-ink">{u.fullName}</p>
                          <p className="text-[12px] text-ink-secondary">{u.email}</p>
                        </td>
                        <td className="px-5 py-3 font-mono-num text-ink">
                          {u.accountCode}
                        </td>
                        <td className="px-5 py-3">
                          <Badge tone={u.role === "admin" ? "olive" : "neutral"}>
                            {u.role}
                          </Badge>
                        </td>
                        <td className="px-5 py-3">
                          <Badge tone={u.isVerified ? "approved" : "neutral"}>
                            {u.isVerified ? "Verified" : "Standard"}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              void handleToggleUserVerified(u.id, !u.isVerified)
                            }
                          >
                            {u.isVerified ? "Remove Badge" : "Verify User"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
              <Pagination
                page={users.page}
                totalPages={users.totalPages}
                onPageChange={users.setPage}
              />
            </div>
          ) : (
            <EmptyState
              title="No users match your search"
              description="Try clearing the search query or role/verification filters."
              action={
                userQuery || userRoleFilter || userVerifiedFilter ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setUserSearchInput("");
                      setUserQuery("");
                      setUserRoleFilter("");
                      setUserVerifiedFilter("");
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          )}
        </section>
      )}

      {/* 4. Blog Manager */}
      {tab === "blog" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setBlogQuery(blogSearchInput.trim());
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <div className="relative flex min-w-[200px] items-center">
                <IconSearch className="pointer-events-none absolute left-3 h-4 w-4 text-ink-secondary" />
                <Input
                  type="search"
                  aria-label="Search blog articles"
                  value={blogSearchInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBlogSearchInput(val);
                    if (val === "" && blogQuery !== "") setBlogQuery("");
                  }}
                  placeholder="Search articles"
                  className="h-9 pl-9 text-[13px]"
                />
              </div>
              <Select
                aria-label="Filter articles by status"
                value={blogStatusFilter}
                onChange={(e) => setBlogStatusFilter(e.target.value as "" | BlogStatus)}
                className="h-9 w-auto min-w-[130px] text-[13px]"
              >
                <option value="">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </Select>
              <Button type="submit" variant="secondary" size="sm">
                Search
              </Button>
            </form>
            <Button onClick={() => openBlogEditor(null)}>
              <IconPlus className="h-4 w-4" />
              New Article
            </Button>
          </div>
          {posts.items.length > 0 ? (
            <div className={posts.fetching ? "flex flex-col gap-4 opacity-60 transition-opacity" : "flex flex-col gap-4 transition-opacity"}>
              <Card className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-surface-secondary text-[12px] text-ink-secondary">
                    <tr>
                      <th className="px-5 py-3 font-medium">Title</th>
                      <th className="px-5 py-3 font-medium">Category</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Created</th>
                      <th className="px-5 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {posts.items.map(({ post }) => (
                      <tr key={post.id}>
                        <td className="px-5 py-3 font-medium text-ink">
                          {post.title}
                        </td>
                        <td className="px-5 py-3 text-ink-secondary">
                          {BLOG_CATEGORY_LABELS[post.category]}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={post.status} />
                            {post.isFeatured && <Badge tone="olive">Featured</Badge>}
                          </div>
                        </td>
                        <td className="px-5 py-3 font-mono-num text-ink-secondary">
                          {formatDate(post.createdAt)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openBlogEditor(post)}
                            >
                              Edit
                            </Button>
                            {post.status === "published" && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => void handleBlogFeaturedToggle(post)}
                              >
                                {post.isFeatured ? "Unfeature" : "Feature"}
                              </Button>
                            )}
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void handleBlogPublishToggle(post)}
                            >
                              {post.status === "published" ? "Unpublish" : "Publish"}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              aria-label="Delete article"
                              onClick={() => void handleBlogDelete(post.id)}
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
                page={posts.page}
                totalPages={posts.totalPages}
                onPageChange={posts.setPage}
              />
            </div>
          ) : (
            <EmptyState
              title="No blog articles found"
              description={
                blogQuery || blogStatusFilter
                  ? "Try clearing your search or status filter."
                  : "Publish market news, buyer guides, or property deals to populate the public blog."
              }
              action={
                blogQuery || blogStatusFilter ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setBlogSearchInput("");
                      setBlogQuery("");
                      setBlogStatusFilter("");
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          )}
        </section>
      )}

      {/* Release Payout Modal */}
      <Modal
        open={Boolean(payoutTarget)}
        onClose={() => setPayoutTarget(null)}
        title="Release Seller Payout"
        description={
          payoutTarget
            ? `Release ${formatMoney(payoutTarget.reservation.totalPriceAmount, payoutTarget.reservation.currencyCode)} to ${payoutTarget.seller.fullName}.`
            : undefined
        }
      >
        <form onSubmit={handleReleasePayout} className="flex flex-col gap-4">
          <Field label="Payout Reference Code" htmlFor="payout-ref" required>
            <Input
              id="payout-ref"
              required
              value={payoutRef}
              onChange={(e) => setPayoutRef(e.target.value)}
              placeholder="e.g. PAYOUT-2026-0081"
              className="font-mono-num"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPayoutTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={releasing}>
              Release Payout &amp; Complete
            </Button>
          </div>
        </form>
      </Modal>

      {/* Blog Create / Edit Modal */}
      <Modal
        open={blogModalOpen}
        onClose={() => setBlogModalOpen(false)}
        size="lg"
        title={editingPost ? "Edit Market Article" : "New Market Article"}
      >
        <form onSubmit={handleSaveBlog} className="flex flex-col gap-4">
          <Field label="Title" htmlFor="blog-title" required>
            <Input
              id="blog-title"
              required
              value={blogTitle}
              onChange={(e) => setBlogTitle(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="blog-cat" required>
              <Select
                id="blog-cat"
                value={blogCategory}
                onChange={(e) => setBlogCategory(e.target.value as BlogCategory)}
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Cover Image URL (optional)" htmlFor="blog-cover">
              <div className="flex gap-2">
                <Input
                  id="blog-cover"
                  value={blogCoverUrl}
                  onChange={(e) => setBlogCoverUrl(e.target.value)}
                  placeholder="/images/land-parcel.jpg"
                />
                <label className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-outline bg-surface-secondary px-3 text-[12px] font-medium text-ink hover:border-primary">
                  <IconUpload className="h-4 w-4" />
                  <span>{uploadingCover ? "…" : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingCover}
                    onChange={(e) => void handleBlogCoverUpload(e.target.files)}
                    className="sr-only"
                  />
                </label>
              </div>
            </Field>
          </div>
          <Field label="Excerpt" htmlFor="blog-excerpt" required>
            <Textarea
              id="blog-excerpt"
              rows={2}
              required
              value={blogExcerpt}
              onChange={(e) => setBlogExcerpt(e.target.value)}
            />
          </Field>
          <Field label="Article Content" htmlFor="blog-content" required>
            <Textarea
              id="blog-content"
              rows={6}
              required
              value={blogContent}
              onChange={(e) => setBlogContent(e.target.value)}
            />
          </Field>
          {!editingPost && (
            <label className="inline-flex items-center gap-2 text-[13px] text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={blogPublishNow}
                onChange={(e) => setBlogPublishNow(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              Publish immediately
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBlogModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingBlog}>
              {editingPost ? "Save Changes" : "Create Article"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminPage() {
  return (
    <DashboardShell
      variant="admin"
      title="Admin Console"
      subtitle="Platform moderation, booking-fee verification, escrow payouts, users, and editorial publishing."
    >
      <AuthGuard requireAdmin>
        <AdminConsoleContent />
      </AuthGuard>
    </DashboardShell>
  );
}
