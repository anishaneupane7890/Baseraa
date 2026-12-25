"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  appointmentsApi,
  escrowApi,
  propertiesApi,
} from "@/lib/api/endpoints";
import {
  CATEGORY_LABELS,
  LISTING_TYPE_LABELS,
  PLACEHOLDER_IMAGES,
} from "@/lib/constants";
import {
  formatArea,
  formatLocation,
  formatMoney,
  getLocalIsoDate,
  humanizeEnum,
  sanitizeExternalUrl,
  sanitizeImageUrl,
} from "@/lib/format";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import type { PropertyDetail } from "@/lib/types";
import { PublicShell } from "@/components/layout/PublicShell";
import { MortgageCalculatorWidget } from "@/components/features/MortgageCalculatorWidget";
import { PropertyMapEmbed } from "@/components/features/PropertyMap";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert, Card, Skeleton } from "@/components/ui/Feedback";
import { Field, Input, Textarea } from "@/components/ui/Input";
import {
  IconArrowLeft,
  IconCalculator,
  IconCalendar,
  IconHeart,
  IconLock,
  IconMapPin,
  IconMessage,
  IconPlay,
  IconShield,
} from "@/components/ui/Icons";

function PropertyDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, toggleWishlist } = useAuth();
  const toast = useToast();

  const [detail, setDetail] = useState<PropertyDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mediaTab, setMediaTab] = useState<"photo" | "video">("photo");
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);

  // Booking reservation form
  const [bookingRef, setBookingRef] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);

  // Appointment form (null means "use signed-in user default"; "" means user cleared it)
  const [reqName, setReqName] = useState<string | null>(null);
  const [reqContact, setReqContact] = useState<string | null>(null);
  const [preferredDate, setPreferredDate] = useState("");
  const [slotStart, setSlotStart] = useState("10:00");
  const [slotEnd, setSlotEnd] = useState("11:00");
  const [note, setNote] = useState("");
  const [apptError, setApptError] = useState<string | null>(null);
  const [apptBusy, setApptBusy] = useState(false);

  const todayIso = getLocalIsoDate();
  const effectiveReqName = reqName ?? user?.fullName ?? "";
  const effectiveReqContact =
    reqContact ?? user?.whatsappNumber ?? user?.email ?? "";

  const propertyParam = params?.id ?? "";
  const [loadedParam, setLoadedParam] = useState<string>("");
  const loading = Boolean(propertyParam) && loadedParam !== propertyParam;

  useEffect(() => {
    if (!propertyParam) return;
    let active = true;
    (async () => {
      try {
        const data = await propertiesApi.detail(propertyParam);
        if (!active) return;
        setDetail(data);
        setWishlisted(data.isWishlisted);
        setMediaTab("photo");
        setSelectedMediaIdx(0);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load property details.",
        );
        setDetail(null);
      } finally {
        if (active) setLoadedParam(propertyParam);
      }
    })();
    return () => {
      active = false;
    };
  }, [propertyParam]);

  const handleToggleWishlist = async () => {
    if (!detail) return;
    if (!user) {
      toast.info("Sign in to save properties to your wishlist.");
      return;
    }
    try {
      const saved = await toggleWishlist(detail.property.id);
      setWishlisted(saved);
      toast.success(saved ? "Saved to wishlist." : "Removed from wishlist.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Wishlist update failed.");
    }
  };

  const handleBookProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    if (!user) {
      router.push(`/auth?next=${encodeURIComponent(`/properties/${detail.property.slug}`)}`);
      return;
    }
    setBookingBusy(true);
    try {
      const created = await escrowApi.create({
        propertyId: detail.property.id,
        referenceCode: bookingRef.trim() || undefined,
      });
      toast.success(
        `Booking reservation ${created.referenceCode} created. Awaiting admin verification.`,
      );
      setBookingRef("");
      router.push("/dashboard/buyer#bookings");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not create reservation.",
      );
    } finally {
      setBookingBusy(false);
    }
  };

  const handleScheduleAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setApptError(null);
    if (!user) {
      router.push(`/auth?next=${encodeURIComponent(`/properties/${detail.property.slug}`)}`);
      return;
    }
    if (!effectiveReqName.trim() || !effectiveReqContact.trim()) {
      setApptError("Please enter your name and contact details.");
      return;
    }
    if (!preferredDate || preferredDate < todayIso) {
      setApptError("Please choose today or a future date.");
      return;
    }
    if (slotEnd <= slotStart) {
      setApptError("End time must be later than start time.");
      return;
    }
    setApptBusy(true);
    try {
      await appointmentsApi.schedule({
        propertyId: detail.property.id,
        requesterName: effectiveReqName.trim(),
        requesterContact: effectiveReqContact.trim(),
        preferredDate,
        slotStart,
        slotEnd,
        note: note.trim() || null,
      });
      toast.success("Site-visit appointment requested.");
      setNote("");
      router.push("/dashboard/buyer#appointments");
    } catch (err) {
      setApptError(
        err instanceof Error ? err.message : "Could not request appointment.",
      );
    } finally {
      setApptBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-5 py-10 lg:px-12">
        <Skeleton className="h-[420px] w-full" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Skeleton className="h-[360px] lg:col-span-8" />
          <Skeleton className="h-[360px] lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20">
        <Alert
          tone="error"
          title="Property unavailable"
          message={error ?? "We could not find the requested listing."}
          action={
            <Link
              href="/properties"
              className="text-[13px] font-medium text-primary hover:underline"
            >
              Browse listings →
            </Link>
          }
        />
      </div>
    );
  }

  const { property, media, map, owner } = detail;
  const photos = media.filter((m) => m.mediaType === "photo");
  const videos = media.filter((m) => m.mediaType === "video");
  const activeList = mediaTab === "photo" ? photos : videos;
  const activeMedia = activeList[selectedMediaIdx] ?? activeList[0] ?? null;
  const fallbackImg = PLACEHOLDER_IMAGES[property.category];
  const isOwner = user?.id === property.sellerId;

  const specs = [
    { label: "Listing Code", value: property.listingCode, mono: true },
    { label: "Category", value: CATEGORY_LABELS[property.category] },
    { label: "Transaction", value: LISTING_TYPE_LABELS[property.listingType] },
    ...(property.subtypeLabel
      ? [{ label: "Subtype", value: property.subtypeLabel }]
      : []),
    { label: "Area", value: formatArea(property), mono: true },
    ...(property.category !== "land" && property.bedrooms !== null
      ? [{ label: "Bedrooms", value: String(property.bedrooms), mono: true }]
      : []),
    ...(property.category !== "land" && property.bathrooms !== null
      ? [{ label: "Bathrooms", value: String(property.bathrooms), mono: true }]
      : []),
    ...(property.parkingSpaces !== null
      ? [{ label: "Parking", value: String(property.parkingSpaces), mono: true }]
      : []),
    { label: "Availability", value: humanizeEnum(property.availabilityStatus) },
    { label: "Title Verified", value: property.isTitleVerified ? "Yes" : "Pending" },
  ];

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-8 lg:px-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/properties"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-ink"
          >
            <IconArrowLeft className="h-4 w-4" />
            Back to listings
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="#mortgage-calculator"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-outline bg-surface-card px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-surface-secondary"
            >
              <IconCalculator className="h-4 w-4 text-primary" />
              Mortgage Calculator
            </a>
            <Button variant="secondary" size="sm" onClick={handleToggleWishlist}>
              <IconHeart className="h-4 w-4 text-primary" filled={wishlisted} />
              {wishlisted ? "Saved in Wishlist" : "Save to Wishlist"}
            </Button>
          </div>
        </div>

        {/* Media Showcase */}
        <section className="mb-8 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMediaTab("photo");
                setSelectedMediaIdx(0);
              }}
              className={`rounded-[8px] border px-3.5 py-1.5 text-[13px] font-medium cursor-pointer transition-colors ${
                mediaTab === "photo"
                  ? "border-primary bg-olive-tint text-ink"
                  : "border-outline text-ink-secondary hover:text-ink"
              }`}
            >
              Photos ({photos.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setMediaTab("video");
                setSelectedMediaIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3.5 py-1.5 text-[13px] font-medium cursor-pointer transition-colors ${
                mediaTab === "video"
                  ? "border-primary bg-olive-tint text-ink"
                  : "border-outline text-ink-secondary hover:text-ink"
              }`}
            >
              <IconPlay className="h-3.5 w-3.5" />
              Videos ({videos.length})
            </button>
          </div>

          <div className="overflow-hidden rounded-[16px] border border-outline bg-surface-secondary aspect-[16/9] max-h-[520px] w-full">
            {mediaTab === "video" && activeMedia ? (
              <video
                src={sanitizeImageUrl(activeMedia.url, "")}
                controls
                className="h-full w-full object-cover"
              />
            ) : mediaTab === "video" ? (
              <div className="flex h-full items-center justify-center text-[14px] text-ink-secondary">
                No videos uploaded for this property yet.
              </div>
            ) : (
              <img
                src={sanitizeImageUrl(activeMedia?.url, fallbackImg)}
                alt={activeMedia?.altText || property.title}
                className="h-full w-full object-cover"
              />
            )}
          </div>

          {activeList.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {activeList.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedMediaIdx(idx)}
                  className={`h-20 w-28 shrink-0 overflow-hidden rounded-[10px] border-2 cursor-pointer transition-colors ${
                    idx === selectedMediaIdx ? "border-primary" : "border-outline"
                  }`}
                >
                  {item.mediaType === "video" ? (
                    <div className="flex h-full w-full items-center justify-center bg-surface-card text-primary">
                      <IconPlay className="h-5 w-5" />
                    </div>
                  ) : (
                    <img
                      src={sanitizeImageUrl(item.url, fallbackImg)}
                      alt={item.altText || `${property.title} ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Two-column Content Layout (8fr / 4fr) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-8 lg:col-span-8">
            {/* Header */}
            <div className="flex flex-col gap-3 border-b border-outline pb-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="olive">{LISTING_TYPE_LABELS[property.listingType]}</Badge>
                <Badge tone="neutral">{CATEGORY_LABELS[property.category]}</Badge>
                <StatusBadge status={property.availabilityStatus} />
                {property.isTitleVerified && (
                  <Badge tone="approved">
                    <IconShield className="h-3 w-3" />
                    Title Verified
                  </Badge>
                )}
              </div>
              <h1 className="font-display text-[28px] font-bold tracking-tight text-ink sm:text-[36px]">
                {property.title}
              </h1>
              <p className="flex items-center gap-1.5 text-[14px] text-ink-secondary">
                <IconMapPin className="h-4 w-4 text-primary" />
                {map.addressLine}, {formatLocation(property)}
              </p>
              <p className="font-mono-num text-[28px] font-semibold text-ink">
                {formatMoney(property.price, property.currencyCode)}
                {property.listingType === "rent" && property.rentInterval && (
                  <span className="text-[14px] font-normal text-ink-secondary">
                    {" "}
                    / {property.rentInterval}
                  </span>
                )}
              </p>
            </div>

            {/* Overview */}
            <section className="flex flex-col gap-3">
              <h2 className="font-display text-[22px] font-semibold text-ink">
                Property Overview
              </h2>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-secondary">
                {property.description}
              </p>
            </section>

            {/* Specifications Table */}
            <section className="flex flex-col gap-3">
              <h2 className="font-display text-[22px] font-semibold text-ink">
                Specifications
              </h2>
              <dl className="grid grid-cols-1 border-t border-outline sm:grid-cols-2">
                {specs.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between border-b border-outline px-1 py-3 text-[14px]"
                  >
                    <dt className="text-ink-secondary">{row.label}</dt>
                    <dd
                      className={`font-medium text-ink ${
                        row.mono ? "font-mono-num" : ""
                      }`}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Embedded Map */}
            <section className="flex flex-col gap-3">
              <h2 className="font-display text-[22px] font-semibold text-ink">
                Property Location
              </h2>
              <PropertyMapEmbed
                latitude={map.latitude}
                longitude={map.longitude}
                title={property.title}
                heightClass="h-[380px]"
              />
            </section>
          </div>

          {/* Right Sticky Sidebar (4fr) */}
          <aside className="flex flex-col gap-5 lg:sticky lg:top-[96px] lg:col-span-4">
            {/* Reserve & Booking Fee Card */}
            <Card className="flex flex-col gap-4 p-5">
              <div>
                <span className="text-[12px] font-medium text-ink-secondary">
                  Booking Fee
                </span>
                <p className="mt-1 font-mono-num text-[24px] font-semibold text-ink">
                  {formatMoney(property.bookingFeeAmount, property.currencyCode)}
                </p>
                <p className="mt-1 text-[12px] text-ink-secondary">
                  Held safely by Baseraa. Once our team confirms your payment,
                  you&apos;ll see the owner&apos;s contact details and a
                  deadline to complete the deal.
                </p>
              </div>

              {isOwner ? (
                <Alert
                  tone="info"
                  message="This is your listing. Manage bookings from your Seller Dashboard."
                />
              ) : property.availabilityStatus !== "available" ? (
                <Alert
                  tone="warning"
                  message={`This property is currently ${property.availabilityStatus}.`}
                />
              ) : Number(property.bookingFeeAmount) <= 0 ? (
                <Alert
                  tone="warning"
                  message="This property does not have a booking fee set yet. You can still request a visit below."
                />
              ) : (
                <form onSubmit={handleBookProperty} className="flex flex-col gap-3">
                  <Field
                    label="Payment Reference (optional)"
                    htmlFor="booking-ref"
                    hint="Auto-generated if left blank."
                  >
                    <Input
                      id="booking-ref"
                      value={bookingRef}
                      onChange={(e) => setBookingRef(e.target.value)}
                      placeholder="e.g. BANK-REF-1029"
                      className="font-mono-num"
                    />
                  </Field>
                  <Button type="submit" size="lg" loading={bookingBusy} className="w-full">
                    {user
                      ? "Book This Property"
                      : "Sign In to Book"}
                  </Button>
                </form>
              )}
            </Card>

            {/* Booking-Gated Owner Details Card */}
            <Card className="flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[12px] text-ink-secondary">
                    Property Owner
                  </span>
                  <h2 className="font-display text-[18px] font-semibold text-ink">
                    {owner.fullName}
                  </h2>
                  <span className="font-mono-num text-[11px] text-ink-secondary">
                    {owner.accountCode}
                  </span>
                </div>
                {owner.isVerified && <Badge tone="approved">Verified</Badge>}
              </div>

              {owner.isContactUnlocked ? (
                <div className="flex flex-col gap-2.5 border-t border-outline pt-3 text-[13px]">
                  <Badge tone="approved">Contact Unlocked</Badge>
                  {owner.email && (
                    <p className="text-ink-secondary">
                      Email:{" "}
                      <a
                        href={`mailto:${owner.email}`}
                        className="font-medium text-ink hover:text-primary"
                      >
                        {owner.email}
                      </a>
                    </p>
                  )}
                  {owner.whatsappNumber && (
                    <p className="text-ink-secondary">
                      WhatsApp:{" "}
                      <span className="font-mono-num text-ink">
                        {owner.whatsappNumber}
                      </span>
                    </p>
                  )}
                  {sanitizeExternalUrl(owner.whatsappDirectUrl) && (
                    <a
                      href={sanitizeExternalUrl(owner.whatsappDirectUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-[13px] font-medium text-on-primary hover:bg-primary-hover"
                    >
                      <IconMessage className="h-4 w-4" />
                      Contact on WhatsApp
                    </a>
                  )}
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-[10px] border border-outline bg-surface-secondary p-3 text-[12px] text-ink-secondary">
                  <IconLock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <p>
                    The owner&apos;s email and WhatsApp stay hidden until your
                    booking fee is confirmed. You can still request a visit
                    below.
                  </p>
                </div>
              )}
            </Card>

            {/* Site-Visit Appointment Card */}
            {!isOwner && (
              <Card className="flex flex-col gap-4 p-5">
                <div className="flex items-center gap-2">
                  <IconCalendar className="h-4 w-4 text-primary" />
                  <h2 className="font-display text-[17px] font-semibold text-ink">
                    Schedule a Visit
                  </h2>
                </div>
                {!user ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-[13px] text-ink-secondary">
                      Sign in to request a visit directly with the property owner.
                    </p>
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() =>
                        router.push(
                          `/auth?next=${encodeURIComponent(`/properties/${property.slug}`)}`,
                        )
                      }
                    >
                      Sign In to Request Visit
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleScheduleAppointment}
                    className="flex flex-col gap-3"
                  >
                    {apptError && <Alert tone="error" message={apptError} />}
                    <Field label="Your Name" htmlFor="appt-name" required>
                      <Input
                        id="appt-name"
                        required
                        value={effectiveReqName}
                        onChange={(e) => setReqName(e.target.value)}
                      />
                    </Field>
                    <Field
                      label="Phone or Email"
                      htmlFor="appt-contact"
                      required
                    >
                      <Input
                        id="appt-contact"
                        required
                        value={effectiveReqContact}
                        onChange={(e) => setReqContact(e.target.value)}
                      />
                    </Field>
                    <Field label="Preferred Date" htmlFor="appt-date" required>
                      <Input
                        id="appt-date"
                        type="date"
                        min={todayIso}
                        required
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Start" htmlFor="appt-start" required>
                        <Input
                          id="appt-start"
                          type="time"
                          required
                          value={slotStart}
                          onChange={(e) => setSlotStart(e.target.value)}
                        />
                      </Field>
                      <Field label="End" htmlFor="appt-end" required>
                        <Input
                          id="appt-end"
                          type="time"
                          required
                          value={slotEnd}
                          onChange={(e) => setSlotEnd(e.target.value)}
                        />
                      </Field>
                    </div>
                    <Field label="Note (optional)" htmlFor="appt-note">
                      <Textarea
                        id="appt-note"
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Any questions for the owner?"
                      />
                    </Field>
                    <Button
                      type="submit"
                      variant="secondary"
                      loading={apptBusy}
                      className="w-full"
                    >
                      Request Visit
                    </Button>
                  </form>
                )}
              </Card>
            )}
          </aside>
        </div>

        {/* Full-Width Mortgage Calculator (Buy, Sell & Rent Listings) */}
        <section
          id="mortgage-calculator"
          className="mt-10 flex flex-col gap-5 border-t border-outline pt-10 scroll-mt-24"
        >
          <div>
            <h2 className="font-display text-[24px] font-semibold text-ink">
              {property.listingType === "rent"
                ? "Mortgage & Financing Calculator"
                : "Mortgage Calculator"}
            </h2>
            <p className="mt-1 text-[14px] text-ink-secondary">
              {property.listingType === "rent"
                ? "Estimate monthly loan payments to compare buying vs. renting."
                : "Check your estimated monthly payment, down payment, and total interest for this property."}
            </p>
          </div>
          <MortgageCalculatorWidget
            key={property.id}
            initialPrice={property.price}
            initialCurrency={property.currencyCode}
            propertyId={property.id}
            propertyTitle={property.title}
            showPresets={false}
          />
        </section>
      </div>
  );
}

export default function PropertyDetailPage() {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-5 py-10 lg:px-12">
            <Skeleton className="h-[420px] w-full" />
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <Skeleton className="h-[360px] lg:col-span-8" />
              <Skeleton className="h-[360px] lg:col-span-4" />
            </div>
          </div>
        }
      >
        <PropertyDetailContent />
      </Suspense>
    </PublicShell>
  );
}
