"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { getInitials } from "@/lib/format";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useTheme } from "@/lib/providers/ThemeProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  IconBuilding,
  IconCalculator,
  IconHome,
  IconLayoutDashboard,
  IconLogOut,
  IconMenu,
  IconMoon,
  IconShield,
  IconSun,
  IconUser,
  IconX,
} from "@/components/ui/Icons";
import { BaseraaLogo } from "@/components/ui/Logo";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  matchExact?: boolean;
}

const USER_NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: <IconLayoutDashboard className="h-4 w-4" />,
    matchExact: true,
  },
  {
    href: "/dashboard/buyer",
    label: "Buyer Workspace",
    icon: <IconUser className="h-4 w-4" />,
  },
  {
    href: "/dashboard/seller",
    label: "Seller Workspace",
    icon: <IconBuilding className="h-4 w-4" />,
  },
  {
    href: "/mortgage",
    label: "Mortgage Analyzer",
    icon: <IconCalculator className="h-4 w-4" />,
  },
  {
    href: "/properties",
    label: "Browse Listings",
    icon: <IconHome className="h-4 w-4" />,
  },
];

const ADMIN_NAV: NavItem[] = [
  {
    href: "/admin",
    label: "Admin Console",
    icon: <IconShield className="h-4 w-4" />,
    matchExact: true,
  },
  {
    href: "/dashboard",
    label: "My Workspace",
    icon: <IconLayoutDashboard className="h-4 w-4" />,
    matchExact: true,
  },
  {
    href: "/dashboard/seller",
    label: "Listings Manager",
    icon: <IconBuilding className="h-4 w-4" />,
  },
  {
    href: "/properties",
    label: "Public Directory",
    icon: <IconHome className="h-4 w-4" />,
  },
];

function DashboardShellInner({
  title,
  subtitle,
  actions,
  variant = "user",
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  variant?: "user" | "admin";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: NavItem[] =
    variant === "admin"
      ? ADMIN_NAV
      : user?.role === "admin"
        ? [
            ...USER_NAV,
            {
              href: "/admin",
              label: "Admin Console",
              icon: <IconShield className="h-4 w-4" />,
            },
          ]
        : USER_NAV;

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Signed out.");
      router.push("/");
    } catch {
      toast.error("Failed to sign out.");
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-5">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <BaseraaLogo size="sm" />
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-outline text-ink-secondary lg:hidden"
            aria-label="Close navigation"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const active = item.matchExact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-olive-tint text-ink border border-primary/30"
                    : "text-ink-secondary hover:bg-surface-secondary hover:text-ink border border-transparent"
                }`}
              >
                <span className={active ? "text-primary" : ""}>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3 border-t border-outline pt-4">
        {user && (
          <div className="flex items-center gap-2.5 rounded-[10px] bg-surface-secondary p-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive-tint font-mono-num text-[12px] font-semibold text-primary">
              {getInitials(user.fullName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink">
                {user.fullName}
              </p>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-[11px] text-ink-secondary truncate">
                  {user.accountCode}
                </span>
                {user.isVerified && <Badge tone="approved">Verified</Badge>}
              </div>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleTheme}
            className="flex-1"
          >
            {theme === "dark" ? (
              <IconSun className="h-4 w-4" />
            ) : (
              <IconMoon className="h-4 w-4" />
            )}
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
          </Button>
          {user && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <IconLogOut className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface text-ink">
      {/* Desktop sidebar */}
      <aside className="hidden w-[250px] shrink-0 border-r border-outline bg-surface-card lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/60 lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="h-full w-[260px] border-r border-outline bg-surface-card">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[72px] flex-wrap items-center justify-between gap-4 border-b border-outline bg-surface/95 px-5 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="icon"
              className="lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <IconMenu className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="font-display text-[22px] font-semibold leading-tight text-ink">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[13px] text-ink-secondary">{subtitle}</p>
              )}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function DashboardShell(props: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  variant?: "user" | "admin";
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface text-ink" />
      }
    >
      <DashboardShellInner {...props} />
    </Suspense>
  );
}
