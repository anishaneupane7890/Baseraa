"use client";

import { useEffect, useState } from "react";
import { blogApi } from "@/lib/api/endpoints";
import { BLOG_CATEGORIES } from "@/lib/constants";
import type { BlogCategory, BlogPostWithAuthor } from "@/lib/types";
import { PublicShell } from "@/components/layout/PublicShell";
import { BlogCard } from "@/components/features/BlogCard";
import { Alert, EmptyState, Pagination, Skeleton } from "@/components/ui/Feedback";
import { IconSearch } from "@/components/ui/Icons";

export default function BlogPage() {
  const [category, setCategory] = useState<BlogCategory | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [featured, setFeatured] = useState<BlogPostWithAuthor | null>(null);
  const [items, setItems] = useState<BlogPostWithAuthor[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const trimmed = search.trim();
        const [featRes, listRes] = await Promise.all([
          page === 1 && !category && !trimmed
            ? blogApi.featured().catch(() => ({ item: null }))
            : Promise.resolve({ item: null }),
          blogApi.listPublished({
            category: category || undefined,
            query: trimmed || undefined,
            page,
            pageSize: 6,
          }),
        ]);
        if (!active) return;
        setFeatured(featRes.item);
        setItems(
          featRes.item
            ? listRes.items.filter((i) => i.post.id !== featRes.item!.post.id)
            : listRes.items,
        );
        setTotalPages(listRes.totalPages);
        setError(null);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load blog posts.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, search.trim() ? 260 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [category, search, page]);

  return (
    <PublicShell>
      <div className="mx-auto max-w-[1360px] px-5 py-10 lg:px-12 lg:py-14">
        <header className="mb-8 flex flex-col gap-5 border-b border-outline pb-8">
          <div className="max-w-2xl">
            <h1 className="font-display text-[32px] font-bold tracking-tight text-ink sm:text-[40px]">
              Market Insights &amp; Property Deals
            </h1>
            <p className="mt-2 text-[15px] text-ink-secondary">
              Calm editorial coverage of regional price trends, notable
              closings, escrow guidance, and buyer financing notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCategory("");
                  setPage(1);
                }}
                className={`rounded-full border px-4 py-1.5 text-[13px] font-medium cursor-pointer transition-colors ${
                  category === ""
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline text-ink-secondary hover:text-ink"
                }`}
              >
                All Updates
              </button>
              {BLOG_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => {
                    setCategory(cat.value);
                    setPage(1);
                  }}
                  className={`rounded-full border px-4 py-1.5 text-[13px] font-medium cursor-pointer transition-colors ${
                    category === cat.value
                      ? "border-primary bg-primary text-on-primary"
                      : "border-outline text-ink-secondary hover:text-ink"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative flex w-full max-w-xs items-center">
              <IconSearch className="pointer-events-none absolute left-3 h-4 w-4 text-ink-secondary" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search articles..."
                className="h-10 w-full rounded-[10px] border border-outline bg-surface-card pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col gap-6">
            <Skeleton className="h-[340px] w-full" />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Skeleton className="h-[320px]" />
              <Skeleton className="h-[320px]" />
            </div>
          </div>
        ) : error ? (
          <Alert tone="error" message={error} />
        ) : (
          <div className="flex flex-col gap-8">
            {featured && <BlogCard item={featured} featured />}
            {items.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {items.map((item) => (
                    <BlogCard key={item.post.id} item={item} />
                  ))}
                </div>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </>
            ) : !featured ? (
              <EmptyState
                title="No articles found"
                description="Try switching category filters or check back after the next market update is published."
              />
            ) : null}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
