import Link from "next/link";

export function BaseraaLogo({
  href = "/",
  size = "md",
}: {
  href?: string;
  size?: "sm" | "md";
}) {
  const iconSize = size === "sm" ? 22 : 26;
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-[6px]"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="24"
          height="24"
          rx="5"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M8 20V12.5L14 8L20 12.5V20"
          stroke="#8FA477"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 20V15.5H16V20"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-display font-semibold tracking-tight ${
          size === "sm" ? "text-[18px]" : "text-[20px]"
        }`}
      >
        Baseraa
      </span>
    </Link>
  );
}
