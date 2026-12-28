import {
	ArrowLeftRight,
	Building2,
	CalendarCheck,
	FileText,
	ShieldAlert,
	Users,
	Wallet,
} from "lucide-react";

import { StatCard } from "@/components/admin/stat-card";

export interface StatsGridProps {
	stats: AdminDashboardStats;
}

export function StatsGrid({ stats }: StatsGridProps) {
	return (
		<section aria-label="Platform KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<StatCard
				label="Total Users"
				value={stats.users.total}
				subtext={`${stats.users.admins} admins · ${stats.users.banned} banned`}
				icon={Users}
			/>
			<StatCard
				label="Active Properties"
				value={stats.properties.total}
				subtext={`${stats.properties.available} available · ${stats.properties.booked} booked · ${stats.properties.sold} sold`}
				icon={Building2}
				tone="resolved"
			/>
			<StatCard
				label="Pending Transfer Reviews"
				value={stats.escrow.pendingAdminTransferReviews}
				subtext={`${stats.escrow.pendingPayoutReleases} awaiting payout · ${stats.escrow.completedTransfers} completed`}
				icon={ArrowLeftRight}
				tone={stats.escrow.pendingAdminTransferReviews > 0 ? "pending" : "default"}
			/>
			<StatCard
				label="Escrow & Cancellations"
				value={stats.escrow.activeBookings}
				subtext={`${stats.escrow.activeReservations} reservations · ${stats.escrow.pendingCancelRequests} cancel requests`}
				icon={Wallet}
				tone={stats.escrow.pendingCancelRequests > 0 ? "destructive" : "default"}
			/>
			<StatCard
				label="Appointments"
				value={stats.appointments.total}
				subtext={`${stats.appointments.pending} pending · ${stats.appointments.approved} approved`}
				icon={CalendarCheck}
				tone={stats.appointments.pending > 0 ? "pending" : "default"}
			/>
			<StatCard
				label="Blog Posts"
				value={stats.blogPosts.total}
				subtext={`${stats.blogPosts.published} published · ${stats.blogPosts.drafts} drafts`}
				icon={FileText}
			/>
			<StatCard
				label="Pending Payout Releases"
				value={stats.escrow.pendingPayoutReleases}
				subtext="Approved & buyer-verified transfers ready for payout"
				icon={Wallet}
				tone={stats.escrow.pendingPayoutReleases > 0 ? "pending" : "resolved"}
			/>
			<StatCard
				label="Banned Accounts"
				value={stats.users.banned}
				subtext="Users currently restricted from platform access"
				icon={ShieldAlert}
				tone={stats.users.banned > 0 ? "destructive" : "default"}
			/>
		</section>
	);
}
