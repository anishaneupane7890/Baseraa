"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CATEGORY_LABELS,
  LISTING_TYPE_LABELS,
  PLACEHOLDER_IMAGES,
} from "@/lib/constants";
import {
  formatArea,
  formatLocation,
  formatMoney,
  sanitizeImageUrl,
} from "@/lib/format";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import type { Property, PropertyMedia } from "@/lib/types";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import {
  IconBath,
  IconBed,
  IconHeart,
  IconMapPin,
  IconMaximize,
  IconShield,
} from "@/components/ui/Icons";

export function PropertyCard({
  property,
  primaryMedia,
  initialWishlisted = false,
  onWishlistChange,
  variant = "grid",
  highlighted = false,
  onHover,
}: {
  property: Property;
  primaryMedia: PropertyMedia | null;
  initialWishlisted?: boolean;
  onWishlistChange?: (propertyId: string, saved: boolean) => void;
  variant?: "grid" | "feature" | "horizontal";
  highlighted?: boolean;
  onHover?: (propertyId: string | null) => void;
}) {
  const { user, toggleWishlist } = useAuth();
  const toast = useToast();
  const [wishlistState, setWishlistState] = useState<{
    base: boolean;
    value: boolean;
  }>({ base: initialWishlisted, value: initialWishlisted });
  const wishlisted =
    wishlistState.base === initialWishlisted
      ? wishlistState.value
      : initialWishlisted;
  const setWishlisted = (value: boolean) =>
    setWishlistState({ base: initialWishlisted, value });
  const [toggling, setToggling] = useState(false);

  const imgSrc = sanitizeImageUrl(
    primaryMedia?.url,
    PLACEHOLDER_IMAGES[property.category] ?? "/images/featured-home.jpg",
  );
  const detailHref = `/properties/${property.slug || property.id}`;

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info("Sign in to save properties to your wishlist.");
      return;
    }
    if (toggling) return;
    setToggling(true);
    try {
      const saved = await toggleWishlist(property.id);
      setWishlisted(saved);
      onWishlistChange?.(property.id, saved);
      toast.success(
        saved ? "Saved to your wishlist." : "Removed from wishlist.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update wishlist.",
      );
    } finally {
      setToggling(false);
    }
  };

  const priceSuffix =
    property.listingType === "rent" && property.rentInterval
      ? ` / ${property.rentInterval === "monthly" ? "mo" : "yr"}`
      : "";

  const isHorizontal = variant === "horizontal";

  return (
    <article
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex flex-col justify-between gap-4 rounded-[16px] border bg-surface-card p-4 transition-colors duration-150 ${
        highlighted ? "border-primary" : "border-outline hover:border-primary/60"
      } ${isHorizontal ? "sm:flex-row" : "h-full"}`}
    >
      <Link
        href={detailHref}
        className={`relative block overflow-hidden rounded-[12px] bg-surface-secondary shrink-0 ${
          variant === "feature"
            ? "aspect-[16/11]"
            : isHorizontal
              ? "aspect-[4/3] sm:w-[210px]"
              : "aspect-[3/2]"
        }`}
      >
        <img
          src={imgSrc}
          alt={primaryMedia?.altText || property.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="olive">{LISTING_TYPE_LABELS[property.listingType]}</Badge>
              <span className="text-[12px] font-medium text-ink-secondary">
                {CATEGORY_LABELS[property.category]}
              </span>
              {property.availabilityStatus !== "available" && (
                <StatusBadge status={property.availabilityStatus} />
              )}
              {property.isTitleVerified && (
                <Badge tone="approved">
                  <IconShield className="h-3 w-3" />
                  Verified
                </Badge>
              )}
            </div>
            <button
              type="button"
              onClick={handleToggleWishlist}
              disabled={toggling}
              aria-label={
                wishlisted
                  ? `Remove ${property.title} from wishlist`
                  : `Save ${property.title} to wishlist`
              }
              aria-pressed={wishlisted}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                wishlisted
                  ? "text-primary bg-olive-tint"
                  : "text-ink-secondary hover:bg-surface-secondary hover:text-ink"
              }`}
            >
              <IconHeart className="h-[18px] w-[18px]" filled={wishlisted} />
            </button>
          </div>

          <Link href={detailHref} className="group/title">
            <h3
              className={`font-display font-semibold text-ink transition-colors group-hover/title:text-primary ${
                variant === "feature" ? "text-[22px]" : "text-[18px]"
              } line-clamp-1`}
            >
              {property.title}
            </h3>
          </Link>

          <p className="flex items-center gap-1.5 text-[13px] text-ink-secondary">
            <IconMapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{formatLocation(property)}</span>
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-outline pt-3">
          <div className="flex flex-wrap items-center gap-4 text-[12px] text-ink-secondary">
            {property.category !== "land" && property.bedrooms !== null && (
              <span className="inline-flex items-center gap-1">
                <IconBed className="h-3.5 w-3.5" />
                {property.bedrooms} Bed
              </span>
            )}
            {property.category !== "land" && property.bathrooms !== null && (
              <span className="inline-flex items-center gap-1">
                <IconBath className="h-3.5 w-3.5" />
                {property.bathrooms} Bath
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <IconMaximize className="h-3.5 w-3.5" />
              {formatArea(property)}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-num text-[18px] font-semibold text-ink">
              {formatMoney(property.price, property.currencyCode)}
              <span className="text-[12px] font-normal text-ink-secondary">
                {priceSuffix}
              </span>
            </span>
            <Link
              href={detailHref}
              className="text-[13px] font-medium text-primary hover:underline"
            >
              View details →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
