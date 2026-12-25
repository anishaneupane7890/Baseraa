"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PUBLIC_NAV_LINKS } from "@/lib/constants";
import { getInitials } from "@/lib/format";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useTheme } from "@/lib/providers/ThemeProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import {
  IconHeart,
  IconLogOut,
  IconMenu,
  IconMoon,
  IconSun,
  IconX,
} from "@/components/ui/Icons";
import { BaseraaLogo } from "@/components/ui/Logo";

export function SiteHeader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { user, wishlistCount, logout } = useAuth();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Signed out cleanly.");
      router.push("/");
    } catch {
      toast.error("Failed to sign out. Please try again.");
    }
  };

  return (
    <header className="sticky top-0 z-40 h-[72px] border-b border-outline bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-5 lg:px-12">
        <BaseraaLogo />

        <nav
          aria-label="Primary navigation"
          className="hidden h-full items-center gap-7 md:flex"
        >
          {PUBLIC_NAV_LINKS.map((link) => {
            const [baseHref, queryPart] = link.href.split("?");
            const linkParams = new URLSearchParams(queryPart ?? "");
            const linkListingType = linkParams.get("listingType");
            const currentListingType = searchParams.get("listingType");
            const isActive =
              baseHref !== "/" &&
              pathname.startsWith(baseHref) &&
              (linkListingType
                ? pathname === baseHref && currentListingType === linkListingType
                : link.href === baseHref || pathname === baseHref);
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`inline-flex h-full items-center border-b-2 text-[14px] font-medium transition-colors ${
                  isActive
                    ? "border-primary text-ink"
                    : "border-transparent text-ink-secondary hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Button
            variant="icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            className="border-outline bg-surface-card dark:bg-olive-tint dark:border-primary/30 dark:text-primary"
          >
            {theme === "dark" ? (
              <IconSun className="h-[18px] w-[18px]" />
            ) : (
              <IconMoon className="h-[18px] w-[18px]" />
            )}
          </Button>

          <Link
            href={user ? "/dashboard/buyer#wishlist" : "/auth?next=/dashboard/buyer"}
            aria-label={`Saved wishlist, ${wishlistCount} items`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-outline bg-surface-card text-ink transition-colors hover:bg-surface-secondary"
          >
            <IconHeart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-mono-num text-[11px] font-semibold text-on-primary">
                {wishlistCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href={user.role === "admin" ? "/admin" : "/dashboard"}
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-outline bg-surface-card px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-secondary"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-olive-tint font-mono-num text-[11px] font-semibold text-primary">
                  {getInitials(user.fullName)}
                </span>
                <span className="max-w-[120px] truncate">{user.fullName}</span>
              </Link>
              <Button
                variant="icon"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
              >
                <IconLogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="hidden h-10 items-center justify-center rounded-[10px] bg-primary px-5 text-[14px] font-medium text-on-primary transition-colors hover:bg-primary-hover sm:inline-flex"
            >
              Sign In
            </Link>
          )}

          <Button
            variant="icon"
            className="md:hidden"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <IconX className="h-[18px] w-[18px]" />
            ) : (
              <IconMenu className="h-[18px] w-[18px]" />
            )}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-b border-outline bg-surface-card px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-[8px] px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-surface-secondary"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-outline" />
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-[8px] px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-surface-secondary"
                >
                  Workspace ({user.accountCode})
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-[8px] px-3 py-2.5 text-[14px] font-medium text-primary hover:bg-surface-secondary"
                  >
                    Admin Console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void handleLogout();
                  }}
                  className="rounded-[8px] px-3 py-2.5 text-left text-[14px] font-medium text-status-rejected hover:bg-surface-secondary"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                onClick={() => setMenuOpen(false)}
                className="mt-1 inline-flex h-11 items-center justify-center rounded-[10px] bg-primary text-[14px] font-medium text-on-primary"
              >
                Sign In / Create Account
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
