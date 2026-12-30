import { AlertCircle } from "lucide-react";

export interface DashboardErrorStateProps {
	title?: string;
	description?: string;
}

export function DashboardErrorState({
	title = "Unable to load this section",
	description = "We couldn't fetch the latest records right now. Please refresh the page or try again shortly.",
}: DashboardErrorStateProps) {
	return (
		<div
			role="alert"
			className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive">
			<AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
			<div className="flex flex-col gap-0.5">
				<h3 className="text-sm font-semibold">{title}</h3>
				<p className="text-xs text-destructive/90">{description}</p>
			</div>
		</div>
	);
}
