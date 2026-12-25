import { Skeleton } from "@/components/ui/skeleton";

export default function BlogDetailsLoading() {
	return (
		<div className="flex flex-col gap-6">
			<Skeleton className="h-5 w-28" />

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
				<div className="flex min-w-0 flex-col gap-6">
					<div className="flex flex-col gap-3">
						<Skeleton className="h-4 w-40" />
						<Skeleton className="h-9 w-3/4" />
					</div>
					<Skeleton className="aspect-[16/10] w-full rounded-xl" />
					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-4/5" />
					</div>
				</div>

				<aside className="flex flex-col gap-5">
					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
						<Skeleton className="h-4 w-24" />
						<div className="flex items-center gap-3">
							<Skeleton className="size-11 shrink-0 rounded-full" />
							<div className="flex flex-1 flex-col gap-1.5">
								<Skeleton className="h-4 w-32" />
								<Skeleton className="h-3.5 w-20" />
							</div>
						</div>
					</div>
				</aside>
			</div>
		</div>
	);
}
