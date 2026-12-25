"use client";

import { useEffect, useRef, useState } from "react";
import { propertiesApi, uploadsApi } from "@/lib/api/endpoints";
import {
  AREA_UNITS,
  CURRENCY_OPTIONS,
  DEFAULT_CURRENCY,
  PROPERTY_CATEGORIES,
} from "@/lib/constants";
import {
  isValidLatitude,
  isValidLongitude,
  isValidMediaUrl,
  sanitizeImageUrl,
  toNumeric2Decimal,
} from "@/lib/format";
import { useToast } from "@/lib/providers/ToastProvider";
import type {
  AreaUnit,
  ListingType,
  MediaItemInput,
  Property,
  PropertyCategory,
  PropertyMedia,
  RentInterval,
} from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { IconTrash, IconUpload } from "@/components/ui/Icons";
import { Modal } from "@/components/ui/Modal";

const MAX_PHOTO_BYTES = 10_485_760;

export function PropertyFormModal({
  open,
  onClose,
  editing,
  onSuccess,
  isAdmin = false,
  owners,
}: {
  open: boolean;
  onClose: () => void;
  editing: Property | null;
  onSuccess: () => void;
  isAdmin?: boolean;
  owners?: Array<{ id: string; fullName: string; accountCode: string }>;
}) {
  const toast = useToast();
  const [sellerId, setSellerId] = useState("");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [category, setCategory] = useState<PropertyCategory>(
    editing?.category ?? "home",
  );
  const [subtypeLabel, setSubtypeLabel] = useState(editing?.subtypeLabel ?? "");
  const [listingType, setListingType] = useState<ListingType>(
    editing?.listingType ?? "sale",
  );
  const [rentInterval, setRentInterval] = useState<RentInterval>(
    editing?.rentInterval ?? "monthly",
  );
  const [currencyCode, setCurrencyCode] = useState(
    editing?.currencyCode ?? DEFAULT_CURRENCY,
  );
  const [price, setPrice] = useState(editing?.price ?? "");
  const [bookingFeeAmount, setBookingFeeAmount] = useState(
    editing?.bookingFeeAmount ?? "",
  );
  const [bedrooms, setBedrooms] = useState(
    editing?.bedrooms !== null && editing?.bedrooms !== undefined
      ? String(editing.bedrooms)
      : "3",
  );
  const [bathrooms, setBathrooms] = useState(
    editing?.bathrooms !== null && editing?.bathrooms !== undefined
      ? String(editing.bathrooms)
      : "2",
  );
  const [parkingSpaces, setParkingSpaces] = useState(
    editing?.parkingSpaces !== null && editing?.parkingSpaces !== undefined
      ? String(editing.parkingSpaces)
      : "1",
  );
  const [builtAreaSqft, setBuiltAreaSqft] = useState(
    editing?.builtAreaSqft ?? "1800",
  );
  const [plotAreaValue, setPlotAreaValue] = useState(
    editing?.plotAreaValue ?? "",
  );
  const [plotAreaUnit, setPlotAreaUnit] = useState<AreaUnit>(
    editing?.plotAreaUnit ?? "aana",
  );
  const [addressLine, setAddressLine] = useState(editing?.addressLine ?? "");
  const [locality, setLocality] = useState(editing?.locality ?? "");
  const [city, setCity] = useState(editing?.city ?? "");
  const [region, setRegion] = useState(editing?.region ?? "");
  const [postalCode, setPostalCode] = useState(editing?.postalCode ?? "");
  const [latitude, setLatitude] = useState(editing?.latitude ?? "27.7172");
  const [longitude, setLongitude] = useState(editing?.longitude ?? "85.3240");

  const [mediaItems, setMediaItems] = useState<MediaItemInput[]>([]);
  const [existingMedia, setExistingMedia] = useState<PropertyMedia[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(Boolean(editing));
  const [mediaBusyId, setMediaBusyId] = useState<string | null>(null);
  const [manualMediaUrl, setManualMediaUrl] = useState("");
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) return;
    let active = true;
    propertiesApi
      .listMedia(editing.id)
      .then((items) => {
        if (active) setExistingMedia(items);
      })
      .catch(() => {
        if (active) setExistingMedia([]);
      })
      .finally(() => {
        if (active) setLoadingMedia(false);
      });
    return () => {
      active = false;
    };
  }, [editing]);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const fileList = Array.from(files);
      for (const file of fileList) {
        if (file.type.startsWith("image/") && file.size > MAX_PHOTO_BYTES) {
          throw new Error(`Photo "${file.name}" exceeds the 10 MB limit.`);
        }
      }
      if (editing) {
        const added = await propertiesApi.uploadPropertyMedia(editing.id, fileList);
        setExistingMedia((prev) => [...prev, ...added]);
        toast.success(`Uploaded ${added.length} media file(s) to listing.`);
      } else {
        const uploaded: MediaItemInput[] = [];
        for (const file of fileList) {
          const asset = await uploadsApi.uploadFile(file, "properties");
          const shouldBePrimary =
            asset.mediaType === "photo" &&
            !mediaItems.some((m) => m.isPrimary) &&
            !uploaded.some((m) => m.isPrimary);
          uploaded.push({
            mediaType: asset.mediaType,
            url: asset.url,
            fileSizeBytes: asset.fileSizeBytes,
            altText: title.trim() || file.name,
            sortOrder: mediaItems.length + uploaded.length,
            isPrimary: shouldBePrimary,
          });
        }
        setMediaItems((prev) => [...prev, ...uploaded]);
        mediaInputRef.current?.setCustomValidity("");
        toast.success(`Uploaded ${uploaded.length} media file(s).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleAddMediaUrl = async () => {
    const trimmed = manualMediaUrl.trim();
    if (!trimmed) return;
    if (!isValidMediaUrl(trimmed)) {
      setError("Enter a valid https://, http://, or relative /images/... media URL.");
      return;
    }
    setError(null);
    const isVideo = /\.(mp4|webm|mov)(\?.*)?$/i.test(trimmed);
    const mediaType = isVideo ? "video" : "photo";

    if (editing) {
      setUploading(true);
      try {
        const added = await propertiesApi.addMedia(editing.id, [
          {
            mediaType,
            url: trimmed,
            fileSizeBytes: 512000,
            altText: title.trim() || "Property media",
            sortOrder: existingMedia.length,
            isPrimary: !isVideo && !existingMedia.some((m) => m.isPrimary),
          },
        ]);
        setExistingMedia((prev) => [...prev, ...added]);
        setManualMediaUrl("");
        toast.success("Media URL added to listing.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add media URL.");
      } finally {
        setUploading(false);
      }
      return;
    }

    setMediaItems((prev) => [
      ...prev,
      {
        mediaType,
        url: trimmed,
        fileSizeBytes: 512000,
        altText: title.trim() || "Property photo",
        sortOrder: prev.length,
        isPrimary: !isVideo && !prev.some((m) => m.isPrimary),
      },
    ]);
    mediaInputRef.current?.setCustomValidity("");
    setManualMediaUrl("");
  };

  const handleRemoveNewMedia = (idx: number) => {
    setMediaItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (!next.some((m) => m.isPrimary)) {
        const firstPhotoIdx = next.findIndex((m) => m.mediaType === "photo");
        if (firstPhotoIdx >= 0) {
          next[firstPhotoIdx] = { ...next[firstPhotoIdx]!, isPrimary: true };
        }
      }
      return next.map((m, i) => ({ ...m, sortOrder: i }));
    });
  };

  const handleSetPrimaryExisting = async (mediaId: string) => {
    if (!editing) return;
    setMediaBusyId(mediaId);
    setError(null);
    try {
      await propertiesApi.setPrimaryMedia(editing.id, mediaId);
      setExistingMedia((prev) =>
        prev.map((m) => ({ ...m, isPrimary: m.id === mediaId })),
      );
      toast.success("Primary photo updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set primary photo.");
    } finally {
      setMediaBusyId(null);
    }
  };

  const handleDeleteExisting = async (mediaId: string) => {
    if (!editing) return;
    setMediaBusyId(mediaId);
    setError(null);
    try {
      const res = await propertiesApi.deleteMedia(editing.id, mediaId);
      setExistingMedia((prev) =>
        prev
          .filter((m) => m.id !== mediaId)
          .map((m) => ({
            ...m,
            isPrimary: res.promotedPrimaryId
              ? m.id === res.promotedPrimaryId
              : m.isPrimary,
          })),
      );
      toast.success("Media item removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete media item.");
    } finally {
      setMediaBusyId(null);
    }
  };

  const handleMoveExisting = async (index: number, direction: -1 | 1) => {
    if (!editing) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= existingMedia.length) return;
    const nextOrder = [...existingMedia];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved!);
    setMediaBusyId(moved!.id);
    setError(null);
    try {
      const updated = await propertiesApi.reorderMedia(
        editing.id,
        nextOrder.map((m) => m.id),
      );
      setExistingMedia(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder media.");
    } finally {
      setMediaBusyId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !title.trim() ||
      !description.trim() ||
      !price ||
      !bookingFeeAmount ||
      !addressLine.trim() ||
      !locality.trim() ||
      !city.trim()
    ) {
      setError("Please fill all required fields.");
      return;
    }
    if (Number(price) <= 0) {
      setError("Property price must be greater than zero.");
      return;
    }
    if (Number(bookingFeeAmount) < 0 || Number(bookingFeeAmount) > Number(price)) {
      setError("Booking fee must be between 0 and the property price.");
      return;
    }
    if (category === "land" && (!plotAreaValue || Number(plotAreaValue) <= 0)) {
      setError("Land listings require a valid positive plot area value.");
      return;
    }
    if (category !== "land" && (!builtAreaSqft || Number(builtAreaSqft) <= 0)) {
      setError("Home and apartment listings require built area (sqft).");
      return;
    }
    if (plotAreaValue.trim() && Number(plotAreaValue) <= 0) {
      setError("Plot area value must be greater than zero when provided.");
      return;
    }
    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      setError("Enter valid coordinates (latitude -90 to 90, longitude -180 to 180).");
      return;
    }
    if (!editing && mediaItems.length === 0) {
      const msg = "Add at least one photo or video before publishing.";
      setError(msg);
      toast.error(msg);
      if (mediaInputRef.current) {
        mediaInputRef.current.setCustomValidity(
          "Click 'Add URL' or upload a file to attach at least one photo or video.",
        );
        mediaInputRef.current.reportValidity();
      }
      return;
    }

    const commonPayload = {
      title: title.trim(),
      description: description.trim(),
      category,
      subtypeLabel: subtypeLabel.trim() || null,
      listingType,
      rentInterval: listingType === "rent" ? rentInterval : null,
      currencyCode,
      price: toNumeric2Decimal(price),
      bookingFeeAmount: toNumeric2Decimal(bookingFeeAmount),
      bedrooms: category === "land" ? null : Number(bedrooms || 0),
      bathrooms: category === "land" ? null : Number(bathrooms || 0),
      parkingSpaces: parkingSpaces === "" ? null : Number(parkingSpaces),
      builtAreaSqft: category === "land" ? null : toNumeric2Decimal(builtAreaSqft),
      plotAreaValue: plotAreaValue.trim() ? Number(plotAreaValue).toFixed(4) : null,
      plotAreaUnit: plotAreaValue.trim() ? plotAreaUnit : null,
      addressLine: addressLine.trim(),
      locality: locality.trim(),
      city: city.trim(),
      region: region.trim() || null,
      postalCode: postalCode.trim() || null,
      latitude: Number(latitude).toFixed(6),
      longitude: Number(longitude).toFixed(6),
    };

    setSubmitting(true);
    try {
      if (editing) {
        await propertiesApi.update(editing.id, commonPayload);
        toast.success(
          isAdmin
            ? "Listing updated (moderation status preserved)."
            : "Listing updated. Non-admin edits return to moderation queue for review.",
        );
      } else {
        await propertiesApi.create({
          ...commonPayload,
          ...(isAdmin && sellerId ? { sellerId } : {}),
          media: mediaItems,
        });
        toast.success(
          isAdmin
            ? "Listing created and auto-approved."
            : "Listing created and submitted for admin moderation.",
        );
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save property listing.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={editing ? "Edit Property Listing" : "Create New Property Listing"}
      description={
        editing
          ? isAdmin
            ? "Admin edits apply immediately and preserve the listing's moderation status."
            : "Updating an approved listing resets its moderation status to pending."
          : isAdmin
            ? "Admin-created listings are auto-approved and can be assigned to any account."
            : "Include accurate location coordinates, booking fee, and at least one photo or video."
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {error && <Alert tone="error" message={error} />}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {isAdmin && !editing && owners && owners.length > 0 && (
            <Field
              label="Assign Owner (optional)"
              htmlFor="prop-seller"
              className="sm:col-span-2"
            >
              <Select
                id="prop-seller"
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
              >
                <option value="">Current Admin Account</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.fullName} ({o.accountCode})
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Title" htmlFor="prop-title" required className="sm:col-span-2">
            <Input
              id="prop-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sunlit Courtyard Home in Lalitpur"
            />
          </Field>

          <Field label="Category" htmlFor="prop-cat" required>
            <Select
              id="prop-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as PropertyCategory)}
            >
              {PROPERTY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Subtype Label" htmlFor="prop-subtype">
            <Input
              id="prop-subtype"
              value={subtypeLabel}
              onChange={(e) => setSubtypeLabel(e.target.value)}
              placeholder="e.g. Courtyard Villa, Corner Plot"
            />
          </Field>

          <Field label="Listing Type" htmlFor="prop-txn" required>
            <Select
              id="prop-txn"
              value={listingType}
              onChange={(e) => setListingType(e.target.value as ListingType)}
            >
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
            </Select>
          </Field>

          {listingType === "rent" && (
            <Field label="Rent Interval" htmlFor="prop-interval" required>
              <Select
                id="prop-interval"
                value={rentInterval}
                onChange={(e) => setRentInterval(e.target.value as RentInterval)}
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </Select>
            </Field>
          )}

          <Field label="Currency" htmlFor="prop-currency" required>
            <Select
              id="prop-currency"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Price" htmlFor="prop-price" required>
            <Input
              id="prop-price"
              type="number"
              min="1"
              step="any"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="font-mono-num"
            />
          </Field>

          <Field
            label="Baseraa Booking Fee"
            htmlFor="prop-fee"
            required
            hint="Paid to Baseraa escrow to reserve & unlock contact."
          >
            <Input
              id="prop-fee"
              type="number"
              min="0"
              step="any"
              required
              value={bookingFeeAmount}
              onChange={(e) => setBookingFeeAmount(e.target.value)}
              className="font-mono-num"
            />
          </Field>
        </div>

        <Field label="Description" htmlFor="prop-desc" required>
          <Textarea
            id="prop-desc"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe architecture, neighborhood access, road frontage, and legal clarity..."
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {category !== "land" && (
            <>
              <Field label="Bedrooms" htmlFor="prop-beds">
                <Input
                  id="prop-beds"
                  type="number"
                  min="0"
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                />
              </Field>
              <Field label="Bathrooms" htmlFor="prop-baths">
                <Input
                  id="prop-baths"
                  type="number"
                  min="0"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                />
              </Field>
              <Field label="Built Area (sqft)" htmlFor="prop-built" required>
                <Input
                  id="prop-built"
                  type="number"
                  min="1"
                  step="any"
                  value={builtAreaSqft}
                  onChange={(e) => setBuiltAreaSqft(e.target.value)}
                  className="font-mono-num"
                />
              </Field>
            </>
          )}

          <Field label="Parking Spaces" htmlFor="prop-parking">
            <Input
              id="prop-parking"
              type="number"
              min="0"
              value={parkingSpaces}
              onChange={(e) => setParkingSpaces(e.target.value)}
            />
          </Field>

          <Field
            label="Plot Area Value"
            htmlFor="prop-plot"
            required={category === "land"}
          >
            <Input
              id="prop-plot"
              type="number"
              min="0.01"
              step="any"
              value={plotAreaValue}
              onChange={(e) => setPlotAreaValue(e.target.value)}
              className="font-mono-num"
            />
          </Field>

          <Field label="Plot Unit" htmlFor="prop-plot-unit">
            <Select
              id="prop-plot-unit"
              value={plotAreaUnit}
              onChange={(e) => setPlotAreaUnit(e.target.value as AreaUnit)}
            >
              {AREA_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-outline pt-4">
          <Field label="Address Line" htmlFor="prop-addr" required className="sm:col-span-2">
            <Input
              id="prop-addr"
              required
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Street / Ward / Plot number"
            />
          </Field>
          <Field label="Locality" htmlFor="prop-loc" required>
            <Input
              id="prop-loc"
              required
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="e.g. Sanepa"
            />
          </Field>
          <Field label="City" htmlFor="prop-city" required>
            <Input
              id="prop-city"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Lalitpur"
            />
          </Field>
          <Field label="Region / Province" htmlFor="prop-region">
            <Input
              id="prop-region"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            />
          </Field>
          <Field label="Postal Code" htmlFor="prop-postal">
            <Input
              id="prop-postal"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
            />
          </Field>
          <Field label="Latitude" htmlFor="prop-lat" required>
            <Input
              id="prop-lat"
              type="number"
              step="any"
              required
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="font-mono-num"
            />
          </Field>
          <Field label="Longitude" htmlFor="prop-lng" required>
            <Input
              id="prop-lng"
              type="number"
              step="any"
              required
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="font-mono-num"
            />
          </Field>
        </div>

        {/* Media section */}
        <div className="flex flex-col gap-3 border-t border-outline pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-semibold text-ink">
                Photos &amp; Videos
                {!editing && <span className="ml-1 text-status-rejected">*</span>}
              </h3>
              <p className="text-[12px] text-ink-secondary">
                Upload files directly to Baseraa storage or paste an HTTPS/local media URL.
              </p>
            </div>
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] border border-outline bg-surface-secondary px-3 text-[13px] font-medium text-ink hover:border-primary">
              <IconUpload className="h-4 w-4" />
              <span>{uploading ? "Uploading…" : "Upload Files"}</span>
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                disabled={uploading}
                onChange={(e) => void handleFileUpload(e.target.files)}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <Input
              ref={mediaInputRef}
              placeholder="https://... or /images/featured-home.jpg"
              value={manualMediaUrl}
              required={!editing && mediaItems.length === 0}
              onInvalid={(e) => {
                if (!editing && mediaItems.length === 0) {
                  e.currentTarget.setCustomValidity(
                    "Please upload a photo or video, or enter a media URL and click Add URL.",
                  );
                }
              }}
              onChange={(e) => {
                e.currentTarget.setCustomValidity("");
                setManualMediaUrl(e.target.value);
              }}
            />
            <Button
              variant="secondary"
              disabled={uploading}
              onClick={() => void handleAddMediaUrl()}
            >
              Add URL
            </Button>
          </div>
          {!editing && mediaItems.length === 0 && error && (
            <p className="text-[12px] text-status-rejected" role="alert">
              {error}
            </p>
          )}

          {editing ? (
            loadingMedia ? (
              <p className="text-[12px] text-ink-secondary">Loading existing gallery…</p>
            ) : existingMedia.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {existingMedia.map((m, idx) => (
                  <li
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-outline bg-surface-secondary px-3 py-2 text-[12px]"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {m.mediaType === "photo" ? (
                        <img
                          src={sanitizeImageUrl(m.url, "/images/featured-home.jpg")}
                          alt={m.altText || "Listing photo"}
                          className="h-10 w-14 shrink-0 rounded object-cover border border-outline"
                        />
                      ) : (
                        <span className="inline-flex h-10 w-14 shrink-0 items-center justify-center rounded border border-outline bg-surface-card text-[10px] font-mono-num text-ink-secondary">
                          VIDEO
                        </span>
                      )}
                      <span className="truncate font-mono-num text-ink">{m.url}</span>
                      {m.isPrimary && <Badge tone="olive">Primary</Badge>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={idx === 0 || mediaBusyId === m.id}
                        aria-label="Move media earlier"
                        onClick={() => void handleMoveExisting(idx, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={
                          idx === existingMedia.length - 1 || mediaBusyId === m.id
                        }
                        aria-label="Move media later"
                        onClick={() => void handleMoveExisting(idx, 1)}
                      >
                        ↓
                      </Button>
                      {m.mediaType === "photo" && !m.isPrimary && (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={mediaBusyId === m.id}
                          onClick={() => void handleSetPrimaryExisting(m.id)}
                        >
                          Set Primary
                        </Button>
                      )}
                      <button
                        type="button"
                        disabled={mediaBusyId === m.id || existingMedia.length <= 1}
                        onClick={() => void handleDeleteExisting(m.id)}
                        title={
                          existingMedia.length <= 1
                            ? "Listings must keep at least one media item"
                            : "Remove media item"
                        }
                        className="p-1 text-status-rejected hover:opacity-80 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Remove media item"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-ink-secondary">
                No media items attached yet.
              </p>
            )
          ) : (
            mediaItems.length > 0 && (
              <ul className="flex flex-col gap-2">
                {mediaItems.map((m, idx) => (
                  <li
                    key={`${m.url}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-[10px] border border-outline bg-surface-secondary px-3 py-2 text-[12px]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-mono-num text-ink">
                        [{m.mediaType}] {m.url}
                      </span>
                      {m.isPrimary && <Badge tone="olive">Primary</Badge>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveNewMedia(idx)}
                      className="text-status-rejected hover:opacity-80 cursor-pointer"
                      aria-label="Remove media item"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-outline pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {editing ? "Save Changes" : "Submit Listing"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
