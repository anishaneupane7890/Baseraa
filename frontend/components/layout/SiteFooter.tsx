import Link from "next/link";
import { BaseraaLogo } from "@/components/ui/Logo";

const FOOTER_COLUMNS = [
  {
    heading: "Explore",
    links: [
      { label: "Buy Properties", href: "/properties?listingType=sale" },
      { label: "Rent Properties", href: "/properties?listingType=rent" },
      { label: "Residential Land", href: "/properties?category=land" },
      { label: "Apartments", href: "/properties?category=apartment" },
    ],
  },
  {
    heading: "Tools",
    links: [
      { label: "Mortgage Calculator", href: "/mortgage" },
      { label: "Market News & Blog", href: "/blog" },
      { label: "List a Property", href: "/dashboard/seller" },
      { label: "Buyer Wishlist", href: "/dashboard/buyer#wishlist" },
    ],
  },
  {
    heading: "Account & Escrow",
    links: [
      { label: "Unified Sign In", href: "/auth" },
      { label: "Buyer Workspace", href: "/dashboard/buyer" },
      { label: "Seller Workspace", href: "/dashboard/seller" },
      { label: "Admin Console", href: "/admin" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-outline bg-surface-card">
      <div className="mx-auto max-w-[1360px] px-5 py-14 lg:px-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="flex flex-col gap-3 md:col-span-4">
            <BaseraaLogo />
            <p className="max-w-xs text-[14px] leading-relaxed text-ink-secondary">
              Calm, verified property discovery with booking-fee escrow, seller
              ultimatum protection, and direct owner access after verification.
            </p>
            <p className="font-mono-num text-[12px] text-ink-secondary">
              Homes · Land · Apartments
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading} className="flex flex-col gap-3">
                <h3 className="font-display text-[14px] font-semibold text-ink">
                  {col.heading}
                </h3>
                <ul className="flex flex-col gap-2">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-[13px] text-ink-secondary transition-colors hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-outline pt-6 text-[12px] text-ink-secondary">
          <span>© 2026 Baseraa Property Platform.</span>
          <span>Escrow-protected booking reservations · Unified user accounts</span>
        </div>
      </div>
    </footer>
  );
}
