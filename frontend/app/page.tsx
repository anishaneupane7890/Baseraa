"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { blogApi, propertiesApi } from "@/lib/api/endpoints";
import type { BlogPostWithAuthor, PropertyListItem } from "@/lib/types";
import { PublicShell } from "@/components/layout/PublicShell";
import { BlogCard } from "@/components/features/BlogCard";
import { HomeSearchBar } from "@/components/features/HomeSearchBar";
import { PropertyCard } from "@/components/features/PropertyCard";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import {
  IconArrowRight,
  IconCalculator,
  IconCalendar,
  IconMessage,
  IconShield,
} from "@/components/ui/Icons";

export default function HomePage() {
  const [listings, setListings] = useState<PropertyListItem[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState<string | null>(null);

  const [posts, setPosts] = useState<BlogPostWithAuthor[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadListings = async () => {
      try {
        const featured = await propertiesApi.search({
          isFeatured: true,
          pageSize: 3,
        });
        if (!active) return;
        if (featured.items.length > 0) {
          setListings(featured.items);
        } else {
          const latest = await propertiesApi.search({
            sortBy: "newest",
            pageSize: 3,
          });
          if (active) setListings(latest.items);
        }
      } catch (err) {
        if (active) {
          setListingsError(
            err instanceof Error
              ? err.message
              : "Could not load featured properties.",
          );
        }
      } finally {
        if (active) setListingsLoading(false);
      }
    };

    const loadPosts = async () => {
      try {
        const res = await blogApi.listPublished({ pageSize: 2 });
        if (active) setPosts(res.items);
      } catch {
        // Keep section calm when offline / no posts yet.
      } finally {
        if (active) setPostsLoading(false);
      }
    };

    void loadListings();
    void loadPosts();
    return () => {
      active = false;
    };
  }, []);

  const primaryFeature = listings[0] ?? null;
  const secondaryFeatures = listings.slice(1, 3);

  return (
    <PublicShell>
      {/* 1. Asymmetric Split Hero (7fr / 5fr) */}
      <section className="mx-auto max-w-[1360px] px-5 pb-16 pt-10 lg:px-12 lg:pb-24 lg:pt-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="flex flex-col gap-4">
              <h1 className="font-display text-[34px] font-bold leading-[1.12] tracking-tight text-ink sm:text-[44px] lg:text-[48px] text-balance">
                Find Land, Homes, and Apartments Built Around Your Next Chapter
              </h1>
              <p className="max-w-prose text-[16px] leading-relaxed text-ink-secondary">
                Discover verified residential plots, courtyard homes, and quiet
                apartments to buy, rent, or list directly with transparent
                escrow booking fees and calm scheduling.
              </p>
            </div>
            <HomeSearchBar />
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/5] max-h-[540px] w-full overflow-hidden rounded-[16px] border border-outline bg-surface-secondary">
              <img
                src="/images/hero-residence.jpg"
                alt="Sunlit modern limestone and timber residence framed by olive trees"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Properties Asymmetric Showcase */}
      <section
        id="curated-listings"
        className="mx-auto max-w-[1360px] border-t border-outline px-5 py-16 lg:px-12 lg:py-20"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-[28px] font-semibold tracking-tight text-ink md:text-[36px]">
              Curated Listings
            </h2>
            <p className="text-[14px] text-ink-secondary">
              Selected homes, land parcels, and apartments reviewed for title
              clarity and accurate pricing.
            </p>
          </div>
          <Link
            href="/properties"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-outline bg-transparent px-5 text-[14px] font-medium text-ink transition-colors hover:bg-surface-secondary"
          >
            View All Properties
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {listingsLoading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Skeleton className="h-[460px] lg:col-span-7" />
            <div className="flex flex-col gap-6 lg:col-span-5">
              <Skeleton className="h-[218px]" />
              <Skeleton className="h-[218px]" />
            </div>
          </div>
        ) : listingsError ? (
          <Alert
            tone="error"
            title="Could not load live listings"
            message={listingsError}
            action={
              <Link
                href="/properties"
                className="text-[13px] font-medium text-primary hover:underline"
              >
                Open directory →
              </Link>
            }
          />
        ) : primaryFeature ? (
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <PropertyCard
                property={primaryFeature.property}
                primaryMedia={primaryFeature.primaryMedia}
                initialWishlisted={primaryFeature.isWishlisted}
                variant="feature"
              />
            </div>
            <div className="flex flex-col gap-6 lg:col-span-5">
              {secondaryFeatures.map((item) => (
                <div key={item.property.id} className="flex-1">
                  <PropertyCard
                    property={item.property}
                    primaryMedia={item.primaryMedia}
                    initialWishlisted={item.isWishlisted}
                    variant="grid"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState
            title="No published listings yet"
            description="Once sellers submit properties and an admin approves them, featured listings will appear here automatically."
            action={
              <Link
                href="/dashboard/seller"
                className="inline-flex h-10 items-center justify-center rounded-[10px] bg-primary px-5 text-[14px] font-medium text-on-primary hover:bg-primary-hover"
              >
                List the First Property
              </Link>
            }
          />
        )}
      </section>

      {/* 3. Mortgage & Booking Clarity Band */}
      <section className="mx-auto max-w-[1360px] border-t border-outline px-5 py-16 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Mortgage Card */}
          <div className="flex flex-col justify-between gap-6 rounded-[16px] border border-outline bg-surface-card p-6 lg:p-8">
            <div className="flex flex-col gap-4">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-olive-tint text-primary">
                <IconCalculator className="h-5 w-5" />
              </span>
              <h2 className="font-display text-[26px] font-semibold text-ink">
                Before-You-Buy Mortgage Calculator
              </h2>
              <p className="text-[14px] leading-relaxed text-ink-secondary">
                Evaluate monthly EMI, loan-to-value ratio, and full amortization
                schedules computed directly by Baseraa&apos;s exact minor-unit
                finance engine before you commit a booking fee.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-outline pt-5">
              <span className="font-mono-num text-[13px] text-ink-secondary">
                NPR · USD · INR · Up to 50-year schedule
              </span>
              <Link
                href="/mortgage"
                className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-primary px-5 text-[14px] font-medium text-on-primary hover:bg-primary-hover"
              >
                Analyze Rates
                <IconArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Escrow Clarity Card */}
          <div className="flex flex-col justify-between gap-6 rounded-[16px] border border-outline bg-surface-card p-6 lg:p-8">
            <div className="flex flex-col gap-4">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-olive-tint text-primary">
                <IconShield className="h-5 w-5" />
              </span>
              <h2 className="font-display text-[26px] font-semibold text-ink">
                Verified Owner Contact &amp; Escrow Protection
              </h2>
              <ul className="flex flex-col gap-3 text-[14px] text-ink-secondary">
                <li className="flex items-start gap-3">
                  <IconCalendar className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    <strong className="font-medium text-ink">
                      Appointment Scheduling:
                    </strong>{" "}
                    Request site visits directly with sellers before paying any
                    fee.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <IconShield className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    <strong className="font-medium text-ink">
                      Baseraa Escrow Flow:
                    </strong>{" "}
                    Booking fees and full settlement are held by Baseraa until
                    the seller confirms property transfer within the ultimatum
                    window.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <IconMessage className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    <strong className="font-medium text-ink">
                      Direct WhatsApp Unlock:
                    </strong>{" "}
                    Once your booking fee is verified by an admin, owner email
                    and direct WhatsApp details unlock automatically.
                  </span>
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-outline pt-5">
              <span className="font-mono-num text-[13px] text-ink-secondary">
                Unified Buyer &amp; Seller account
              </span>
              <Link
                href="/auth"
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-outline px-5 text-[14px] font-medium text-ink hover:bg-surface-secondary"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Market News & Property Deals Strip */}
      <section className="mx-auto max-w-[1360px] border-t border-outline px-5 py-16 lg:px-12 lg:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[28px] font-semibold tracking-tight text-ink md:text-[36px]">
              Market News &amp; Property Deals
            </h2>
            <p className="mt-1 text-[14px] text-ink-secondary">
              Recent market shifts, verified closings, and buyer guides from the
              Baseraa desk.
            </p>
          </div>
          <Link
            href="/blog"
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-outline px-5 text-[14px] font-medium text-ink hover:bg-surface-secondary"
          >
            Read All Articles
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {postsLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Skeleton className="h-[340px]" />
            <Skeleton className="h-[340px]" />
          </div>
        ) : posts.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {posts.map((item) => (
              <BlogCard key={item.post.id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No market articles published yet"
            description="Admins can publish market trends, buyer guides, and notable deals straight from the Admin Console."
          />
        )}
      </section>
    </PublicShell>
  );
}
