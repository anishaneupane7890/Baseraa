import type { CSSProperties } from "react";

const MINUTE = 60;
const HOUR = 3_600;
const DAY = 86_400;
const WEEK = 604_800;
const MONTH = 2_592_000; // 30 days
const YEAR = 31_536_000; // 365 days

interface RelativeTimeStyle extends CSSProperties {
	"--e"?: string;
	"--rem"?: string;
}

interface RelativeTimeProps {
	date: Date;
	className?: string;
}

function pluralize(value: number, singular: string, plural: string): string {
	return `${value} ${value === 1 ? singular : plural} ago`;
}

function formatStaticRelative(elapsed: number): string {
	if (elapsed < 1) return "now";
	if (elapsed < MINUTE) return pluralize(elapsed, "sec", "secs");
	if (elapsed < HOUR) return pluralize(Math.floor(elapsed / MINUTE), "min", "mins");
	if (elapsed < DAY) return pluralize(Math.floor(elapsed / HOUR), "hr", "hrs");
	if (elapsed < WEEK) return pluralize(Math.floor(elapsed / DAY), "day", "days");
	if (elapsed < MONTH) return pluralize(Math.floor(elapsed / WEEK), "week", "weeks");
	if (elapsed < YEAR) {
		const months = Math.min(11, Math.floor(elapsed / MONTH));
		return pluralize(months, "month", "months");
	}
	return pluralize(Math.floor(elapsed / YEAR), "year", "years");
}

function getNextBoundary(elapsed: number): number {
	if (elapsed < WEEK) {
		return (Math.floor(elapsed / DAY) + 1) * DAY;
	}
	if (elapsed < MONTH) {
		return Math.min((Math.floor(elapsed / WEEK) + 1) * WEEK, MONTH);
	}
	if (elapsed < YEAR) {
		const months = Math.min(11, Math.floor(elapsed / MONTH));
		return months === 11 ? YEAR : (months + 1) * MONTH;
	}
	return (Math.floor(elapsed / YEAR) + 1) * YEAR;
}

export function RelativeTime({ date, className }: RelativeTimeProps) {
	const timestamp = date.getTime();
	const elapsed = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
	const iso = date.toISOString();
	const initialLabel = formatStaticRelative(elapsed);
	const fullTitle = date.toUTCString();
	const rootClass = className ? `rt-time ${className}` : "rt-time";

	// >= 24 hours: static text unless the next unit rollover happens within 24 hours
	if (elapsed >= DAY) {
		const nextBoundary = getNextBoundary(elapsed);
		const remaining = nextBoundary - elapsed;

		if (remaining > DAY) {
			return (
				<time dateTime={iso} title={fullTitle} className={rootClass}>
					{initialLabel}
				</time>
			);
		}

		const nextLabel = formatStaticRelative(nextBoundary);
		const swapStyle: RelativeTimeStyle = { "--rem": `${remaining}s` };

		return (
			<time dateTime={iso} title={fullTitle} className={rootClass} style={swapStyle}>
				<span className="rt-fallback">{initialLabel}</span>
				<span className="rt-live" aria-hidden="true">
					<span className="rt-layer rt-swap-out">{initialLabel}</span>
					<span className="rt-layer rt-swap-in">{nextLabel}</span>
				</span>
			</time>
		);
	}

	// < 24 hours: mount only the remaining active layers from the current phase onward
	const liveStyle: RelativeTimeStyle = { "--e": `${elapsed}s` };

	return (
		<time dateTime={iso} title={fullTitle} className={rootClass} style={liveStyle}>
			<span className="rt-fallback">{initialLabel}</span>
			<span className="rt-live" aria-hidden="true">
				{elapsed < 1 && <span className="rt-layer rt-now">now</span>}
				{elapsed < 2 && <span className="rt-layer rt-sec-1">1 sec ago</span>}
				{elapsed < MINUTE && <span className="rt-layer rt-secs" />}
				{elapsed < 2 * MINUTE && <span className="rt-layer rt-min-1">1 min ago</span>}
				{elapsed < HOUR && <span className="rt-layer rt-mins" />}
				{elapsed < 2 * HOUR && <span className="rt-layer rt-hr-1">1 hr ago</span>}
				<span className="rt-layer rt-hrs" />
				<span className="rt-layer rt-day-cap">1 day ago</span>
			</span>
		</time>
	);
}
