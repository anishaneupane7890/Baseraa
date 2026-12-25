"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  HERO_PRICE_PRESETS,
  PROPERTY_CATEGORIES,
  RENT_PRICE_PRESETS,
} from "@/lib/constants";
import { buildQueryString } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { IconMapPin, IconSearch } from "@/components/ui/Icons";

type Mode = "sale" | "rent" | "sell";

export function HomeSearchBar() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sale");
  const [location, setLocation] = useState("");
  const [priceIndex, setPriceIndex] = useState(0);
  const [category, setCategory] = useState("");

  const presets = mode === "rent" ? RENT_PRICE_PRESETS : HERO_PRICE_PRESETS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "sell") {
      router.push("/dashboard/seller?new=1");
      return;
    }
    const preset = presets[priceIndex] ?? presets[0];
    const qs = buildQueryString({
      listingType: mode,
      location: location.trim() || undefined,
      category: category || undefined,
      minPrice: preset.min || undefined,
      maxPrice: preset.max || undefined,
    });
    router.push(`/properties${qs}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="flex flex-col gap-4 rounded-[14px] border border-outline bg-surface-card p-4"
    >
      <div
        className="inline-flex w-fit items-center gap-1 rounded-[10px] bg-surface-secondary p-1"
        role="tablist"
        aria-label="Transaction mode"
      >
        {(
          [
            { key: "sale", label: "Buy" },
            { key: "rent", label: "Rent" },
            { key: "sell", label: "Sell" },
          ] as const
        ).map((tab) => {
          const active = mode === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(tab.key);
                setPriceIndex(0);
              }}
              className={`rounded-[7px] px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-primary text-on-primary dark:bg-olive-tint dark:text-ink"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {mode === "sell" ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] text-ink-secondary">
            List your home, land parcel, or apartment directly. Every listing is
            reviewed by Baseraa before appearing in the public directory.
          </p>
          <Button type="submit" size="lg" className="shrink-0">
            List Property
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="flex flex-col gap-1.5 md:col-span-4">
            <label
              htmlFor="hero-search-location"
              className="text-[12px] font-medium text-ink-secondary"
            >
              Location
            </label>
            <div className="relative flex items-center">
              <IconMapPin className="pointer-events-none absolute left-3 h-4 w-4 text-primary" />
              <input
                id="hero-search-location"
                type="search"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City or neighborhood"
                className="h-11 w-full rounded-[10px] border border-outline bg-surface-secondary pl-9 pr-3 text-[14px] text-ink placeholder:text-ink-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-3">
            <label
              htmlFor="hero-search-price"
              className="text-[12px] font-medium text-ink-secondary"
            >
              Price Range
            </label>
            <select
              id="hero-search-price"
              value={priceIndex}
              onChange={(e) => setPriceIndex(Number(e.target.value))}
              className="h-11 w-full cursor-pointer rounded-[10px] border border-outline bg-surface-secondary px-3 font-mono-num text-[13px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {presets.map((p, idx) => (
                <option key={p.label} value={idx}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label
              htmlFor="hero-search-category"
              className="text-[12px] font-medium text-ink-secondary"
            >
              Type
            </label>
            <select
              id="hero-search-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full cursor-pointer rounded-[10px] border border-outline bg-surface-secondary px-3 text-[13px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">All</option>
              {PROPERTY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <Button type="submit" size="lg" className="w-full">
              <IconSearch className="h-4 w-4" />
              Search
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
