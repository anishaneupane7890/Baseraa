import {
	ArrowLeft,
	ArrowLeftRight,
	Building2,
	CalendarCheck,
	FileText,
	LayoutDashboard,
	Menu,
	ShieldCheck,
	Users,
	Wallet,
	X,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

interface AdminNavItem {
	label: string;
	href: string;
	icon: typeof LayoutDashboard;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
	{ label: "Overview", href: "/admin", icon: LayoutDashboard },
	{ label: "Ownership Transfers", href: "/admin/transfers", icon: ArrowLeftRight },
	{ label: "Users", href: "/admin/users", icon: Users },
	{ label: "Escrow", href: "/admin/escrow", icon: Wallet },
	{ label: "Properties", href: "/admin/properties", icon: Building2 },
	{ label: "Appointments", href: "/admin/appointments", icon: CalendarCheck },
	{ label: "Blog", href: "/admin/blog", icon: FileText },
];

export interface AdminShellProps {
	user: AppUser;
	children: ReactNode;
}

function SidebarLinks() {
	return (
		<nav aria-label="Admin navigation" className="flex flex-1 flex-col gap-1 px-3 py-4">
			{ADMIN_NAV_ITEMS.map((item) => {
				const Icon = item.icon;
				return (
					<Link
						key={item.href}
						href={item.href}
						className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
						<Icon
							className="size-4 shrink-0 text-muted-foreground"
							aria-hidden="true"
						/>
						<span>{item.label}</span>
					</Link>
				);
			})}
		</nav>
	);
}

function SidebarFooter({ user }: { user: AppUser }) {
	return (
		<div className="border-t border-sidebar-border p-3">
			<div className="mb-3 rounded-lg bg-muted/60 px-3 py-2">
				<p className="truncate text-xs font-semibold text-foreground">{user.name}</p>
				<p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
			</div>
			<Link
				href="/"
				className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
				<ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
				<span>Back to Site</span>
			</Link>
		</div>
	);
}

export function AdminShell({ user, children }: AdminShellProps) {
	return (
		<div className="min-h-screen bg-background text-foreground">
			{/* Pure-CSS mobile drawer state toggle (0-JS) */}
			<input
				type="checkbox"
				id="admin-sidebar-toggle"
				className="peer hidden"
				aria-label="Toggle admin navigation drawer"
			/>

			{/* Mobile top bar */}
			<header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
				<div className="flex items-center gap-2.5">
					<label
						htmlFor="admin-sidebar-toggle"
						aria-label="Open admin navigation"
						className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-accent">
						<Menu className="size-5" aria-hidden="true" />
					</label>
					<Link href="/admin" className="flex items-center gap-2 font-display font-bold">
						<ShieldCheck className="size-5 text-primary" aria-hidden="true" />
						<span>Baseraa Admin</span>
					</Link>
				</div>
				<Link
					href="/"
					className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
					Back to Site
				</Link>
			</header>

			{/* Pure-CSS mobile backdrop */}
			<label
				htmlFor="admin-sidebar-toggle"
				aria-label="Close admin navigation"
				className="pointer-events-none fixed inset-0 z-40 bg-black/50 opacity-0 backdrop-blur-[1px] transition-opacity duration-200 peer-checked:pointer-events-auto peer-checked:opacity-100 lg:hidden"
			/>

			{/* Sidebar (fixed mobile drawer + persistent desktop sidebar) */}
			<aside className="fixed inset-y-0 left-0 z-50 flex w-64 -translate-x-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 ease-out peer-checked:translate-x-0 lg:translate-x-0">
				<div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
					<Link
						href="/admin"
						className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight">
						<ShieldCheck className="size-5 text-primary" aria-hidden="true" />
						<span>Baseraa Admin</span>
					</Link>
					<label
						htmlFor="admin-sidebar-toggle"
						aria-label="Close admin navigation"
						className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:hidden">
						<X className="size-4" aria-hidden="true" />
					</label>
				</div>

				<SidebarLinks />
				<SidebarFooter user={user} />
			</aside>

			{/* Main content area */}
			<div className="lg:pl-64">
				<main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
					{children}
				</main>
			</div>
		</div>
	);
}
