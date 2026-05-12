import { Cairo } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { cn } from "@/lib/utils";
import Footer from "@/components/layout/Footer";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata = {
  title: "RobinAnime | بث أنمي مميز",
  description: "شاهد أحدث حلقات الأنمي بجودة عالية وتجربة واجهة داكنة فاخرة.",
};

export const viewport = {
  themeColor: "#09090b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body
        className={cn(
          "min-h-screen bg-[#09090b] text-foreground antialiased flex flex-col",
          cairo.variable,
          "font-cairo"
        )}
      >
        <div className="flex-1 flex flex-col">{children}</div>
        <Analytics />
        <Footer />
      </body>
    </html>
  );
}
