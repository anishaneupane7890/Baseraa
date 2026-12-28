"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Ban, Loader2, ShieldCheck, ShieldOff, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AdminService } from "@/lib/services/admin-service";

export interface UserModerationActionsProps {
	userId: string;
	currentRole: string;
	isBanned: boolean;
	isSelf: boolean;
}

export function UserModerationActions({
	userId,
	currentRole,
	isBanned,
	isSelf,
}: UserModerationActionsProps) {
	const router = useRouter();
	const nextRole: AdminUpdateUserRoleBody["role"] = currentRole === "admin" ? "user" : "admin";

	const banAction = useEdenAction({
		label: "AdminSetUserBan",
		action: async () =>
			await AdminService.setUserBan(userId, {
				banned: !isBanned,
				banReason: !isBanned ? "Banned by administrator" : undefined,
			}),
		onSuccess: (updated) => {
			toast.success(updated.banned ? "User has been banned." : "User has been unbanned.");
			router.refresh();
		},
	});

	const roleAction = useEdenAction({
		label: "AdminSetUserRole",
		action: async () =>
			await AdminService.setUserRole(userId, {
				role: nextRole,
			}),
		onSuccess: (updated) => {
			toast.success(`User role updated to ${updated.role}.`);
			router.refresh();
		},
	});

	if (isSelf) {
		return <span className="text-xs text-muted-foreground">Current Admin</span>;
	}

	return (
		<div className="flex flex-wrap items-center justify-end gap-2">
			<Button
				type="button"
				size="sm"
				variant="outline"
				disabled={roleAction.isPending || banAction.isPending}
				onClick={() => roleAction.execute()}
				className="gap-1.5 text-xs">
				{roleAction.isPending ? (
					<Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
				) : currentRole === "admin" ? (
					<ShieldOff className="size-3.5" aria-hidden="true" />
				) : (
					<ShieldCheck className="size-3.5" aria-hidden="true" />
				)}
				<span>{currentRole === "admin" ? "Demote" : "Make Admin"}</span>
			</Button>

			<Button
				type="button"
				size="sm"
				variant={isBanned ? "secondary" : "destructive"}
				disabled={banAction.isPending || roleAction.isPending}
				onClick={() => banAction.execute()}
				className="gap-1.5 text-xs">
				{banAction.isPending ? (
					<Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
				) : isBanned ? (
					<UserCheck className="size-3.5" aria-hidden="true" />
				) : (
					<Ban className="size-3.5" aria-hidden="true" />
				)}
				<span>{isBanned ? "Unban" : "Ban"}</span>
			</Button>
		</div>
	);
}
