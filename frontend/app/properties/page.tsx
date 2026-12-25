"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { propertiesApi } from "@/lib/api/endpoints";
import { PROPERTY_CATEGORIES } from "@/lib/constants";
import {
  buildQueryString,
  MAX_NUMERIC_15_2,
  MAX_SMALLINT,
  parseNonNegativeInteger,
  parseNonNegativeNumber,
} from "@/lib/format";
import type {
  ListingType,
  PaginatedResult,
  PropertyCategory,
  PropertyListItem,
} from "@/lib/types";
import { PublicShell } from "@/components/layout/PublicShell";
import { PropertyCard } from "@/components/features/PropertyCard";
import { DirectoryMapPanel } from "@/components/features/PropertyMap";
import { Button } from "@/components/ui/Button";
import { Alert, EmptyState, Pagination, Skeleton } from "@/components/ui/Feedback";
import { IconMapPin, IconSearch } from "@/components/ui/Icons";

function DirectoryContent() {
  const router = useRouter();
  const sp = useSearchParams();

  const urlLocation = sp.get("location") ?? "";
  const urlMinPrice = sp.get("minPrice") ?? "";
  const urlMaxPrice = sp.get("maxPrice") ?? "";
  const listingType = (sp.get("listingType") as ListingType | null) ?? "";
  const category = (sp.get("category") as PropertyCategory | null) ?? "";
  const minBedrooms = sp.get("minBedrooms") ?? "";
  const minBathrooms = sp.get("minBathrooms") ?? "";
  const isTitleVerified = sp.get("isTitleVerified") === "true";
  const includeReserved = sp.get("includeReserved") === "true";
  const sortBy =
    (sp.get("sortBy") as "newest" | "price_asc" | "price_desc" | null) ?? "newest";
  const rawPage = Number(sp.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const urlFilterKey = `${urlLocation}|${urlMinPrice}|${urlMaxPrice}`;
  const [prevUrlFilterKey, setPrevUrlFilterKey] = useState(urlFilterKey);
  const [location, setLocation] = useState(urlLocation);
  const [minPrice, setMinPrice] = useState(urlMinPrice);
  const [maxPrice, setMaxPrice] = useState(urlMaxPrice);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Sync controlled text inputs whenever URL search params change (Back/Clear/Header links).
  if (prevUrlFilterKey !== urlFilterKey) {
    setPrevUrlFilterKey(urlFilterKey);
    setLocation(urlLocation);
    setMinPrice(urlMinPrice);
    setMaxPrice(urlMaxPrice);
    setFilterError(null);
  }

  const [data, setData] = useState<PaginatedResult<PropertyListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const safeMinPrice = parseNonNegativeNumber(urlMinPrice, MAX_NUMERIC_15_2);
        const safeMaxPrice = parseNonNegativeNumber(urlMaxPrice, MAX_NUMERIC_15_2);
        if (safeMinPrice !== null && safeMaxPrice !== null && safeMinPrice > safeMaxPrice) {
          setError("Minimum price cannot exceed maximum price.");
          setData(null);
          return;
        }
        const safeBeds = parseNonNegativeInteger(minBedrooms, MAX_SMALLINT);
        const safeBaths = parseNonNegativeInteger(minBathrooms, MAX_SMALLINT);
        const res = await propertiesApi.search({
          location: urlLocation || undefined,
          listingType: listingType || undefined,
          category: category || undefined,
          minPrice: safeMinPrice !== null ? safeMinPrice.toFixed(2) : undefined,
          maxPrice: safeMaxPrice !== null ? safeMaxPrice.toFixed(2) : undefined,
          minBedrooms: safeBeds ?? undefined,
          minBathrooms: safeBaths ?? undefined,
          isTitleVerified: isTitleVerified ? true : undefined,
          includeReserved: includeReserved ? true : undefined,
          sortBy,
          page,
          pageSize: 8,
        });
        if (!active) return;
        setData(res);
        setActivePinId(res.items[0]?.property.id ?? null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load property listings.",
        );
        setData(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    urlLocation,
    urlMinPrice,
    urlMaxPrice,
    listingType,
    category,
    minBedrooms,
    minBathrooms,
    isTitleVerified,
    includeReserved,
    sortBy,
    page,
    reloadTick,
  ]);

  const applyFilters = (overrides?: Partial<{
    location: string;
    minPrice: string;
    maxPrice: string;
    listingType: ListingType | "";
    category: PropertyCategory | "";
    minBedrooms: string;
    minBathrooms: string;
    isTitleVerified: boolean;
    includeReserved: boolean;
    sortBy: "newest" | "price_asc" | "price_desc";
    page: number;
  }>) => {
    const next = {
      location: overrides?.location ?? location,
      minPrice: overrides?.minPrice ?? minPrice,
      maxPrice: overrides?.maxPrice ?? maxPrice,
      listingType: overrides?.listingType ?? listingType,
      category: overrides?.category ?? category,
      minBedrooms: overrides?.minBedrooms ?? minBedrooms,
      minBathrooms: overrides?.minBathrooms ?? minBathrooms,
      isTitleVerified: overrides?.isTitleVerified ?? isTitleVerified,
      includeReserved: overrides?.includeReserved ?? includeReserved,
      sortBy: overrides?.sortBy ?? sortBy,
      page: overrides?.page ?? 1,
    };
    const minStr = next.minPrice.trim();
    const maxStr = next.maxPrice.trim();
    const minNum = parseNonNegativeNumber(minStr, MAX_NUMERIC_15_2);
    const maxNum = parseNonNegativeNumber(maxStr, MAX_NUMERIC_15_2);
    if (minStr && minNum === null) {
      setFilterError("Minimum price must be between 0 and 9,999,999,999,999.99.");
      return;
    }
    if (maxStr && maxNum === null) {
      setFilterError("Maximum price must be between 0 and 9,999,999,999,999.99.");
      return;
    }
    if (minNum !== null && maxNum !== null && minNum > maxNum) {
      setFilterError("Minimum price cannot exceed maximum price.");
      return;
    }
    const safeBeds = parseNonNegativeInteger(next.minBedrooms, MAX_SMALLINT);
    const safeBaths = parseNonNegativeInteger(next.minBathrooms, MAX_SMALLINT);
    setFilterError(null);
    const qs = buildQueryString({
      location: next.location.trim() || undefined,
      minPrice: minNum !== null ? minNum.toFixed(2) : undefined,
      maxPrice: maxNum !== null ? maxNum.toFixed(2) : undefined,
      listingType: next.listingType || undefined,
      category: next.category || undefined,
      minBedrooms: safeBeds ?? undefined,
      minBathrooms: safeBaths ?? undefined,
      isTitleVerified: next.isTitleVerified ? "true" : undefined,
      includeReserved: next.includeReserved ? "true" : undefined,
      sortBy: next.sortBy !== "newest" ? next.sortBy : undefined,
      page: next.page > 1 ? next.page : undefined,
    });
    router.push(`/properties${qs}`);
  };

  const resetFilters = () => {
    setLocation("");
    setMinPrice("");
    setMaxPrice("");
    setFilterError(null);
    router.push("/properties");
  };

  return (
    <>
      {/* Sticky Filter Bar */}
      <section
        aria-label="Property filters"
        className="sticky top-[72px] z-30 border-b border-outline bg-surface-card/95 backdrop-blur"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters({ page: 1 });
          }}
          className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 lg:px-12"
        >
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative flex min-w-[200px] flex-1 max-w-[280px] items-center">
              <IconMapPin className="pointer-events-none absolute left-3 h-4 w-4 text-primary" />
              <input
                type="search"
                aria-label="Filter by location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, locality, or title"
                className="h-10 w-full rounded-[10px] border border-outline bg-surface-secondary pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                aria-label="Minimum price"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  if (filterError) setFilterError(null);
                }}
                className="h-10 w-[92px] rounded-[10px] border border-outline bg-surface-secondary px-2.5 font-mono-num text-[12px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <span className="text-ink-secondary">–</span>
              <input
                type="number"
                min="0"
                aria-label="Maximum price"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  if (filterError) setFilterError(null);
                }}
                className="h-10 w-[92px] rounded-[10px] border border-outline bg-surface-secondary px-2.5 font-mono-num text-[12px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Listing Type Pills */}
            <div className="inline-flex h-10 items-center gap-1 rounded-[10px] bg-surface-secondary p-1">
              {(
                [
                  { value: "", label: "All" },
                  { value: "sale", label: "Buy" },
                  { value: "rent", label: "Rent" },
                ] as const
              ).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => applyFilters({ listingType: item.value, page: 1 })}
                  className={`h-8 rounded-[7px] px-3 text-[12px] font-medium cursor-pointer transition-colors ${
                    listingType === item.value
                      ? "bg-primary text-on-primary"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Category Select (mobile/tablet) */}
            <select
              aria-label="Property category"
              value={category}
              onChange={(e) =>
                applyFilters({
                  category: e.target.value as PropertyCategory | "",
                  page: 1,
                })
              }
              className="h-10 rounded-[10px] border border-outline bg-surface-secondary px-2.5 text-[12px] text-ink focus:border-primary focus:outline-none xl:hidden"
            >
              <option value="">All Types</option>
              {PROPERTY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            {/* Category Pills (desktop) */}
            <div className="hidden items-center gap-1 xl:flex">
              <button
                type="button"
                onClick={() => applyFilters({ category: "", page: 1 })}
                className={`h-10 rounded-[10px] border px-3 text-[12px] font-medium cursor-pointer transition-colors ${
                  category === ""
                    ? "border-primary bg-olive-tint text-ink"
                    : "border-outline text-ink-secondary hover:text-ink"
                }`}
              >
                All Types
              </button>
              {PROPERTY_CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => applyFilters({ category: c.value, page: 1 })}
                  className={`h-10 rounded-[10px] border px-3 text-[12px] font-medium cursor-pointer transition-colors ${
                    category === c.value
                      ? "border-primary bg-olive-tint text-ink"
                      : "border-outline text-ink-secondary hover:text-ink"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Minimum bedrooms"
              value={minBedrooms}
              onChange={(e) =>
                applyFilters({ minBedrooms: e.target.value, page: 1 })
              }
              className="h-10 rounded-[10px] border border-outline bg-surface-secondary px-2.5 text-[12px] text-ink focus:border-primary focus:outline-none"
            >
              <option value="">Any beds</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={String(n)}>
                  {n}+ Beds
                </option>
              ))}
            </select>

            <select
              aria-label="Minimum bathrooms"
              value={minBathrooms}
              onChange={(e) =>
                applyFilters({ minBathrooms: e.target.value, page: 1 })
              }
              className="h-10 rounded-[10px] border border-outline bg-surface-secondary px-2.5 text-[12px] text-ink focus:border-primary focus:outline-none"
            >
              <option value="">Any baths</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={String(n)}>
                  {n}+ Baths
                </option>
              ))}
            </select>

            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-outline bg-surface-secondary px-3 text-[12px] font-medium text-ink">
              <input
                type="checkbox"
                checked={isTitleVerified}
                onChange={(e) =>
                  applyFilters({ isTitleVerified: e.target.checked, page: 1 })
                }
                className="h-3.5 w-3.5 rounded accent-primary"
              />
              Verified Title
            </label>

            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-outline bg-surface-secondary px-3 text-[12px] font-medium text-ink">
              <input
                type="checkbox"
                checked={includeReserved}
                onChange={(e) =>
                  applyFilters({ includeReserved: e.target.checked, page: 1 })
                }
                className="h-3.5 w-3.5 rounded accent-primary"
              />
              Include Reserved
            </label>
          </div>

          <div className="flex items-center gap-3">
            <label className="hidden cursor-pointer items-center gap-2 text-[12px] font-medium text-ink lg:inline-flex">
              <input
                type="checkbox"
                checked={showMap}
                onChange={(e) => setShowMap(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              Show Map
            </label>
            <Button type="submit" size="md">
              <IconSearch className="h-4 w-4" />
              Search
            </Button>
          </div>
        </form>
        {filterError && (
          <div className="mx-auto max-w-[1360px] px-5 pb-3 lg:px-12">
            <p className="text-[12px] text-status-rejected" role="alert">
              {filterError}
            </p>
          </div>
        )}
      </section>

      {/* Main Results Workspace */}
      <div className="mx-auto max-w-[1360px] px-5 py-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className={showMap ? "lg:col-span-7" : "lg:col-span-12"}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
              <div className="flex items-baseline gap-3">
                <h1 className="font-display text-[24px] font-semibold text-ink">
                  Available Properties
                </h1>
                <span className="font-mono-num text-[13px] text-ink-secondary">
                  {data ? `${data.total} listing${data.total === 1 ? "" : "s"}` : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-[12px] text-ink-secondary">
                  Sort by
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) =>
                    applyFilters({
                      sortBy: e.target.value as "newest" | "price_asc" | "price_desc",
                      page: 1,
                    })
                  }
                  className="h-9 rounded-[8px] border border-outline bg-surface-card px-2.5 text-[13px] text-ink focus:border-primary focus:outline-none"
                >
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div
                className={`grid grid-cols-1 gap-6 ${
                  showMap ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3"
                }`}
              >
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-[360px]" />
                ))}
              </div>
            ) : error ? (
              <Alert
                tone="error"
                title="Unable to load listings"
                message={error}
                action={
                  <Button variant="secondary" size="sm" onClick={() => setReloadTick((t) => t + 1)}>
                    Retry
                  </Button>
                }
              />
            ) : data && data.items.length > 0 ? (
              <>
                <div
                  className={`grid grid-cols-1 gap-6 ${
                    showMap ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3"
                  }`}
                >
                  {data.items.map((item) => (
                    <PropertyCard
                      key={item.property.id}
                      property={item.property}
                      primaryMedia={item.primaryMedia}
                      initialWishlisted={item.isWishlisted}
                      highlighted={showMap && activePinId === item.property.id}
                      onHover={(id) => {
                        if (id) setActivePinId(id);
                      }}
                    />
                  ))}
                </div>
                <Pagination
                  page={page}
                  totalPages={data.totalPages}
                  onPageChange={(nextPage) => applyFilters({ page: nextPage })}
                />
              </>
            ) : (
              <EmptyState
                title="No properties match your filters"
                description="Try widening your price range, clearing the location keyword, or switching property category."
                action={
                  <Button variant="secondary" onClick={resetFilters}>
                    Clear All Filters
                  </Button>
                }
              />
            )}
          </div>

          {showMap && (
            <div className="hidden lg:col-span-5 lg:block">
              <DirectoryMapPanel
                properties={data?.items.map((i) => i.property) ?? []}
                activeId={activePinId}
                onSelect={setActivePinId}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function PropertiesPage() {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1360px] px-5 py-12 lg:px-12">
            <Skeleton className="h-[420px] w-full" />
          </div>
        }
      >
        <DirectoryContent />
      </Suspense>
    </PublicShell>
  );
}
