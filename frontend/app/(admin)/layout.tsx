import { getServerUser } from "@auth/server_side_service";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminLayout({
	children,
}: Readonly<{
	children: ReactNode;
}>) {
	const user: AppUser = await getServerUser();
	user.ensureAdmin();

	return <AdminShell user={user}>{children}</AdminShell>;
}
