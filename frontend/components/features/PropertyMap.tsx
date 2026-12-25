"use client";

import Link from "next/link";
import { formatCompactPrice, formatLocation } from "@/lib/format";
import type { Property } from "@/lib/types";
import { IconExternalLink, IconMapPin } from "@/components/ui/Icons";

export function buildOsmEmbedUrl(lat: number, lng: number, delta = 0.025): string {
  const minLng = (lng - delta).toFixed(5);
  const minLat = (lat - delta).toFixed(5);
  const maxLng = (lng + delta).toFixed(5);
  const maxLat = (lat + delta).toFixed(5);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng},${minLat},${maxLng},${maxLat}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`;
}

export function PropertyMapEmbed({
  latitude,
  longitude,
  title,
  heightClass = "h-[360px]",
}: {
  latitude: string | number;
  longitude: string | number;
  title: string;
  heightClass?: string;
}) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const valid = Number.isFinite(lat) && Number.isFinite(lng);

  if (!valid) {
    return (
      <div
        className={`flex ${heightClass} items-center justify-center rounded-[14px] border border-outline bg-surface-secondary text-[13px] text-ink-secondary`}
      >
        Map coordinates unavailable for this listing.
      </div>
    );
  }

  const embedUrl = buildOsmEmbedUrl(lat, lng);
  const externalUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`;

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`relative w-full ${heightClass} overflow-hidden rounded-[14px] border border-outline bg-surface-secondary`}
      >
        <iframe
          title={`Map location for ${title}`}
          src={embedUrl}
          className="h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="flex items-center justify-between text-[12px] text-ink-secondary">
        <span className="font-mono-num">
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          Open in OpenStreetMap
          <IconExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}

export function DirectoryMapPanel({
  properties,
  activeId,
  onSelect,
}: {
  properties: Property[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  const selected =
    properties.find((p) => p.id === activeId) ?? properties[0] ?? null;

  return (
    <div className="sticky top-[168px] flex flex-col gap-4 rounded-[16px] border border-outline bg-surface-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconMapPin className="h-4 w-4 text-primary" />
          <h2 className="font-display text-[15px] font-semibold text-ink">
            Location Map
          </h2>
        </div>
        <span className="font-mono-num text-[12px] text-ink-secondary">
          {properties.length} pin{properties.length === 1 ? "" : "s"}
        </span>
      </div>

      {selected ? (
        <>
          <PropertyMapEmbed
            latitude={selected.latitude}
            longitude={selected.longitude}
            title={selected.title}
            heightClass="h-[340px]"
          />

          <div className="flex flex-wrap gap-1.5">
            {properties.map((p) => {
              const isSelected = p.id === selected.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelect(p.id)}
                  className={`rounded-full border px-3 py-1 font-mono-num text-[12px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary text-on-primary"
                      : "border-outline bg-surface-secondary text-ink hover:border-primary/60"
                  }`}
                >
                  {formatCompactPrice(p.price, p.currencyCode, p.rentInterval)}
                </button>
              );
            })}
          </div>

          <div className="rounded-[12px] border border-outline bg-surface-secondary p-3">
            <p className="font-display text-[14px] font-semibold text-ink line-clamp-1">
              {selected.title}
            </p>
            <p className="mt-0.5 text-[12px] text-ink-secondary">
              {formatLocation(selected)}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="font-mono-num text-[14px] font-semibold text-primary">
                {formatCompactPrice(
                  selected.price,
                  selected.currencyCode,
                  selected.rentInterval,
                )}
              </span>
              <Link
                href={`/properties/${selected.slug || selected.id}`}
                className="text-[12px] font-medium text-ink hover:text-primary"
              >
                Inspect listing →
              </Link>
            </div>
          </div>
        </>
      ) : (
        <div className="flex h-[340px] items-center justify-center rounded-[12px] border border-dashed border-outline text-[13px] text-ink-secondary">
          No properties match these filters yet.
        </div>
      )}
    </div>
  );
}
