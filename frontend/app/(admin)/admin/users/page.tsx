import { getServerUser } from "@auth/server_side_service";
import Link from "next/link";

import { UserModerationActions } from "@/components/admin/user-moderation-actions";
import { normalizeAdminUserSearchFilters, searchAdminUsers } from "@/lib/services/admin-service";
import { cn } from "@/lib/utils";

const USER_FILTER_TABS = [
	{ label: "All Users", key: "all", href: "/admin/users" },
	{ label: "Admins", key: "admin", href: "/admin/users?role=admin" },
	{ label: "Standard Users", key: "user", href: "/admin/users?role=user" },
	{ label: "Banned", key: "banned", href: "/admin/users?banned=true" },
] as const;

export default async function AdminUsersPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const currentUser: AppUser = await getServerUser();
	const rawParams = await searchParams;
	const filters = await normalizeAdminUserSearchFilters(rawParams);
	const result = await searchAdminUsers(filters);

	const activeKey = filters.banned
		? "banned"
		: filters.role === "admin"
			? "admin"
			: filters.role === "user"
				? "user"
				: "all";

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
					Users
				</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Manage user roles and account moderation across Baseraa.
				</p>
			</div>

			<nav aria-label="Filter users" className="flex flex-wrap gap-2">
				{USER_FILTER_TABS.map((tab) => (
					<Link
						key={tab.key}
						href={tab.href}
						className={cn(
							"rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors",
							activeKey === tab.key
								? "border-primary bg-primary text-primary-foreground"
								: "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
						)}>
						{tab.label}
					</Link>
				))}
			</nav>

			{result.data.length === 0 ? (
				<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
					No users found for this filter.
				</div>
			) : (
				<div className="overflow-x-auto rounded-xl border border-border bg-card shadow-(--shadow-card)">
					<table className="w-full min-w-[720px] border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
								<th className="px-4 py-3">User</th>
								<th className="px-4 py-3">Role</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3">Joined</th>
								<th className="px-4 py-3 text-right">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border">
							{result.data.map((u) => (
								<tr key={u.id} className="transition-colors hover:bg-muted/20">
									<td className="px-4 py-3">
										<p className="font-medium text-foreground">{u.name}</p>
										<p className="text-xs text-muted-foreground">{u.email}</p>
									</td>
									<td className="px-4 py-3">
										<span
											className={cn(
												"inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
												u.role === "admin"
													? "bg-secondary text-secondary-foreground"
													: "bg-muted text-muted-foreground",
											)}>
											{u.role}
										</span>
									</td>
									<td className="px-4 py-3">
										<span
											className={cn(
												"inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
												u.banned
													? "bg-destructive/15 text-destructive"
													: "bg-status-resolved text-status-resolved-foreground",
											)}>
											{u.banned ? "Banned" : "Active"}
										</span>
									</td>
									<td className="px-4 py-3 text-xs text-muted-foreground">
										{new Date(u.createdAt).toLocaleDateString()}
									</td>
									<td className="px-4 py-3 text-right">
										<UserModerationActions
											userId={u.id}
											currentRole={u.role}
											isBanned={Boolean(u.banned)}
											isSelf={u.id === currentUser.id}
										/>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
