import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

/* Inline social glyphs — lucide-react in this project (v1.14.0) doesn't ship
   YouTube/Instagram/Discord/Telegram, so we keep the brand marks honest. */
function TelegramIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
    </svg>
  );
}

function DiscordIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M20.317 4.369A19.79 19.79 0 0 0 16.558 3a13.36 13.36 0 0 0-.6 1.232 18.27 18.27 0 0 0-5.487 0A12.51 12.51 0 0 0 9.864 3a19.74 19.74 0 0 0-3.762 1.37C2.8 9.245 1.94 14.001 2.37 18.69a19.91 19.91 0 0 0 6.06 3.063c.49-.668.92-1.378 1.296-2.124a12.94 12.94 0 0 1-2.04-.978c.171-.126.34-.257.5-.39a14.21 14.21 0 0 0 12.227 0c.16.137.328.268.5.39-.652.39-1.337.717-2.044.98.376.745.806 1.456 1.296 2.122a19.84 19.84 0 0 0 6.063-3.063c.502-5.434-.85-10.146-3.91-14.32zM8.02 15.93c-1.196 0-2.181-1.1-2.181-2.45 0-1.35.965-2.45 2.18-2.45 1.215 0 2.2 1.1 2.18 2.45 0 1.35-.965 2.45-2.18 2.45zm7.96 0c-1.196 0-2.18-1.1-2.18-2.45 0-1.35.965-2.45 2.18-2.45s2.2 1.1 2.18 2.45c0 1.35-.965 2.45-2.18 2.45z" />
    </svg>
  );
}

function YoutubeIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505a3.017 3.017 0 0 0-2.122 2.136C0 8.07 0 12 0 12s0 3.93.501 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.377.505 9.377.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function InstagramIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919C8.416 2.175 8.796 2.163 12 2.163zm0-2.163C8.741 0 8.332.014 7.052.072 2.695.272.273 2.69.073 7.052.014 8.332 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.332 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.668-.072-4.948-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  { name: "Telegram",  href: "#", Icon: TelegramIcon },
  { name: "Discord",   href: "#", Icon: DiscordIcon },
  { name: "YouTube",   href: "#", Icon: YoutubeIcon },
  { name: "Instagram", href: "#", Icon: InstagramIcon },
];

export default function Footer() {
  const t = useTranslations("Footer");

  return (
    <footer className="relative w-full border-t border-white/5 bg-[#0a0a0d] mt-auto">
      <div className="container mx-auto px-4 md:px-8 py-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          {/* Brand + text links — start side, follows reading direction */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              href="/"
              className="text-white font-bold text-sm hover:text-primary transition-colors"
            >
              {t("brand")}
            </Link>
            <Link
              href="/"
              className="text-zinc-500 text-sm hover:text-white transition-colors"
            >
              {t("termsPrivacy")}
            </Link>
            <Link
              href="/"
              className="text-zinc-500 text-sm hover:text-white transition-colors"
            >
              {t("contacts")}
            </Link>
          </div>

          {/* Social icons — end side, mirrors automatically in RTL */}
          <div className="flex items-center gap-2">
            {SOCIAL_LINKS.map(({ name, href, Icon }) => (
              <a
                key={name}
                href={href}
                aria-label={name}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-zinc-900/80 border border-white/5 text-zinc-400 hover:text-white hover:bg-primary hover:border-primary hover:shadow-[0_0_15px_rgba(136,8,8,0.5)] transition-all"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
