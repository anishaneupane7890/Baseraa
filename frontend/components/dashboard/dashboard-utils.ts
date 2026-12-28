export function formatCurrency(amount: number, currencyCode = "NPR"): string {
	try {
		return new Intl.NumberFormat("en-NP", {
			style: "currency",
			currency: currencyCode,
			maximumFractionDigits: 0,
		}).format(amount);
	} catch {
		return `${currencyCode} ${amount.toLocaleString()}`;
	}
}

export function formatDateTime(value: Date | string | null | undefined): string {
	if (!value) return "—";
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return new Intl.DateTimeFormat("en-US", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(date);
}

export function formatDate(value: Date | string | null | undefined): string {
	if (!value) return "—";
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return new Intl.DateTimeFormat("en-US", {
		dateStyle: "medium",
	}).format(date);
}

export function getStatusBadgeClass(status: string): string {
	switch (status) {
		case "approved":
		case "available":
		case "booked":
		case "verified":
		case "completed":
			return "bg-status-resolved text-status-resolved-foreground";
		case "rejected":
		case "cancelled":
		case "failed":
			return "bg-destructive/15 text-destructive";
		case "reserved":
		case "pending":
		default:
			return "bg-status-pending text-status-pending-foreground";
	}
}
