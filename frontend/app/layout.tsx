import type { Metadata } from "next";
import { AppProviders } from "@/lib/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Baseraa — Verified Property Discovery & Escrow",
    template: "%s | Baseraa",
  },
  description:
    "Discover verified homes, residential plots, and apartments to buy, rent, or list directly with transparent escrow reservations and calm scheduling.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('baseraa-theme');
    var root = document.documentElement;
    if (stored === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;600&family=Outfit:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-surface text-ink font-body antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
