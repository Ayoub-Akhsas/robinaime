import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { cn } from "@/lib/utils";
import Footer from "@/components/layout/Footer";
import { ContactModalProvider } from "@/contexts/ContactModalContext";

function siteMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      return new URL(raw);
    } catch {
      /* fall through */
    }
  }
  return new URL("https://robinanime.fun");
}

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: siteMetadataBase(),
  title: "RobinAnime | بث أنمي مميز",
  description: "شاهد أحدث حلقات الأنمي بجودة عالية وتجربة واجهة داكنة فاخرة.",
};

export const viewport = {
  themeColor: "#09090b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <head>
        <link rel="dns-prefetch" href="https://witanime.you" />
        <link rel="preconnect" href="https://witanime.you" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.myanimelist.net" />
        <link rel="preconnect" href="https://cdn.myanimelist.net" crossOrigin="anonymous" />
      </head>
      <body
        className={cn(
          "min-h-screen bg-[#09090b] text-foreground antialiased flex flex-col",
          cairo.variable,
          "font-cairo"
        )}
      >
        <ContactModalProvider>
          <div className="flex-1 flex flex-col">{children}</div>
          <Analytics />
          <SpeedInsights />
          <Footer />
        </ContactModalProvider>
      </body>
    </html>
  );
}
