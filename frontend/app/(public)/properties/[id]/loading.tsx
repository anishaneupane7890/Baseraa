import { Skeleton } from "@/components/ui/skeleton";

export default function PropertyDetailsLoading() {
	return (
		<div className="flex flex-col gap-6">
			<Skeleton className="h-5 w-36" />

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
				<div className="flex min-w-0 flex-col gap-6">
					<div className="flex flex-col gap-3">
						<div className="flex items-center gap-2">
							<Skeleton className="h-6 w-20 rounded-full" />
							<Skeleton className="h-6 w-20 rounded-full" />
							<Skeleton className="h-4 w-28" />
						</div>
						<Skeleton className="h-9 w-3/4" />
						<Skeleton className="h-4 w-1/2" />
					</div>

					<Skeleton className="aspect-[16/10] w-full rounded-xl" />

					<div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-3">
						{Array.from({ length: 6 }).map((_, idx) => (
							<Skeleton key={idx} className="h-16 rounded-lg" />
						))}
					</div>

					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
						<Skeleton className="h-5 w-40" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-2/3" />
					</div>
				</div>

				<aside className="hidden flex-col gap-5 lg:flex">
					<div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
						<Skeleton className="h-8 w-2/3" />
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-10 w-full rounded-full" />
						<Skeleton className="h-10 w-full rounded-lg" />
					</div>
				</aside>
			</div>
		</div>
	);
}
