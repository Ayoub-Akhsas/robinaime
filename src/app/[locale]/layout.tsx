import {NextIntlClientProvider} from 'next-intl';
import {getMessages, setRequestLocale} from 'next-intl/server';
import {Cairo} from "next/font/google";
import "../globals.css";
import {cn} from "@/lib/utils";
import {routing} from "@/i18n/routing";
import {notFound} from 'next/navigation';
import Footer from "@/components/layout/Footer";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export const metadata = {
  title: "Witanime | Premium Anime Streaming",
  description: "Watch the latest anime episodes with high quality, fast streaming, and premium UI.",
};

export const viewport = {
  themeColor: "#09090b",
};

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;

  // Ensure that the incoming `locale` is valid
  if (!routing.locales.includes(locale as any)) {
    notFound();
  }
 
  // Enable static rendering
  setRequestLocale(locale);
 
  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages();
 
  const direction = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={direction} className="dark">
      <body className={cn(
        "min-h-screen bg-[#09090b] text-foreground antialiased flex flex-col",
        cairo.variable,
        "font-cairo"
      )}>
        <NextIntlClientProvider messages={messages}>
          <div className="flex-1 flex flex-col">
            {children}
          </div>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
