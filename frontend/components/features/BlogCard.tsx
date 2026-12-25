import Link from "next/link";
import { BLOG_CATEGORY_LABELS } from "@/lib/constants";
import { formatDate, sanitizeImageUrl } from "@/lib/format";
import type { BlogPostWithAuthor } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";

export function BlogCard({
  item,
  featured = false,
}: {
  item: BlogPostWithAuthor;
  featured?: boolean;
}) {
  const { post, author } = item;
  const imgSrc = sanitizeImageUrl(
    post.coverImageUrl,
    featured ? "/images/land-parcel.jpg" : "/images/featured-home.jpg",
  );

  if (featured) {
    return (
      <article className="grid grid-cols-1 gap-6 overflow-hidden rounded-[16px] border border-outline bg-surface-card p-4 lg:grid-cols-12 lg:p-6">
        <Link
          href={`/blog/${post.slug}`}
          className="overflow-hidden rounded-[12px] bg-surface-secondary aspect-[16/10] lg:col-span-7"
        >
          <img
            src={imgSrc}
            alt={post.coverImageAlt || post.title}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
        </Link>
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="olive">Featured</Badge>
              <Badge tone="neutral">{BLOG_CATEGORY_LABELS[post.category]}</Badge>
            </div>
            <Link href={`/blog/${post.slug}`} className="group">
              <h2 className="font-display text-[26px] font-semibold leading-tight text-ink transition-colors group-hover:text-primary">
                {post.title}
              </h2>
            </Link>
            <p className="text-[14px] leading-relaxed text-ink-secondary">
              {post.excerpt}
            </p>
          </div>
          <div className="flex items-center justify-between border-t border-outline pt-3 text-[12px] text-ink-secondary">
            <span>
              {author.fullName} · {post.readTimeMinutes} min read
            </span>
            <span className="font-mono-num">
              {formatDate(post.publishedAt || post.createdAt)}
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="flex h-full flex-col justify-between gap-4 rounded-[16px] border border-outline bg-surface-card p-4 transition-colors hover:border-primary/60">
      <div className="flex flex-col gap-3">
        <Link
          href={`/blog/${post.slug}`}
          className="overflow-hidden rounded-[12px] bg-surface-secondary aspect-[16/10]"
        >
          <img
            src={imgSrc}
            alt={post.coverImageAlt || post.title}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
        </Link>
        <div className="flex items-center justify-between gap-2 text-[12px] text-ink-secondary">
          <Badge tone="olive">{BLOG_CATEGORY_LABELS[post.category]}</Badge>
          <span className="font-mono-num">{post.readTimeMinutes} min read</span>
        </div>
        <Link href={`/blog/${post.slug}`} className="group">
          <h3 className="font-display text-[19px] font-semibold leading-snug text-ink transition-colors group-hover:text-primary">
            {post.title}
          </h3>
        </Link>
        <p className="line-clamp-3 text-[14px] leading-relaxed text-ink-secondary">
          {post.excerpt}
        </p>
      </div>
      <div className="flex items-center justify-between border-t border-outline pt-3 text-[12px] text-ink-secondary">
        <span>{author.fullName}</span>
        <span className="font-mono-num">
          {formatDate(post.publishedAt || post.createdAt)}
        </span>
      </div>
    </article>
  );
}
