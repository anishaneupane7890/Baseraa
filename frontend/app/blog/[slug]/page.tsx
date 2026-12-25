"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { blogApi } from "@/lib/api/endpoints";
import { BLOG_CATEGORY_LABELS } from "@/lib/constants";
import { formatDate, sanitizeImageUrl } from "@/lib/format";
import type { BlogPostWithAuthor } from "@/lib/types";
import { PublicShell } from "@/components/layout/PublicShell";
import { Badge } from "@/components/ui/Badge";
import { Alert, Skeleton } from "@/components/ui/Feedback";
import { IconArrowLeft } from "@/components/ui/Icons";

function BlogArticleContent() {
  const params = useParams<{ slug: string }>();
  const slugParam = params?.slug ?? "";
  const [item, setItem] = useState<BlogPostWithAuthor | null>(null);
  const [loadedSlug, setLoadedSlug] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const loading = Boolean(slugParam) && loadedSlug !== slugParam;

  useEffect(() => {
    if (!slugParam) return;
    let active = true;
    blogApi
      .bySlug(slugParam)
      .then((res) => {
        if (!active) return;
        setItem(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load article.",
        );
        setItem(null);
      })
      .finally(() => {
        if (active) setLoadedSlug(slugParam);
      });
    return () => {
      active = false;
    };
  }, [slugParam]);

  return (
    <article className="mx-auto max-w-3xl px-5 py-10 lg:py-14">
        <Link
          href="/blog"
          className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-ink"
        >
          <IconArrowLeft className="h-4 w-4" />
          Back to Market Blog
        </Link>

        {loading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-[340px] w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : error || !item ? (
          <Alert
            tone="error"
            title="Article not found"
            message={error ?? "This article may have been unpublished or removed."}
          />
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="olive">{BLOG_CATEGORY_LABELS[item.post.category]}</Badge>
              <span className="font-mono-num text-[12px] text-ink-secondary">
                {item.post.readTimeMinutes} min read
              </span>
              <span className="text-[12px] text-ink-secondary">·</span>
              <span className="font-mono-num text-[12px] text-ink-secondary">
                {formatDate(item.post.publishedAt || item.post.createdAt)}
              </span>
            </div>

            <h1 className="font-display text-[32px] font-bold leading-tight text-ink sm:text-[40px]">
              {item.post.title}
            </h1>

            <p className="text-[17px] leading-relaxed text-ink-secondary">
              {item.post.excerpt}
            </p>

            <div className="text-[13px] text-ink-secondary">
              Written by{" "}
              <span className="font-medium text-ink">{item.author.fullName}</span>
            </div>

            <div className="overflow-hidden rounded-[16px] border border-outline bg-surface-secondary aspect-[16/9]">
              <img
                src={sanitizeImageUrl(
                  item.post.coverImageUrl,
                  "/images/land-parcel.jpg",
                )}
                alt={item.post.coverImageAlt || item.post.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="whitespace-pre-line text-[16px] leading-[1.8] text-ink">
              {item.post.content}
            </div>
          </div>
        )}
      </article>
  );
}

export default function BlogArticlePage() {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-5 py-10 lg:py-14">
            <Skeleton className="h-[420px] w-full" />
          </div>
        }
      >
        <BlogArticleContent />
      </Suspense>
    </PublicShell>
  );
}
