"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import SearchBar from "../ui/SearchBar";
import { useContactModal } from "@/contexts/ContactModalContext";

const navLinks = [
  { name: "الرئيسية", href: "/" },
  { name: "قائمة الأنمي", href: "/anime-list" },
  { name: "أفلام الأنمي", href: "/anime-movies" },
  { name: "أنميات الموسم", href: "/season" },
  { name: "مواعيد الحلقات", href: "/schedule" },
  { name: "اتصل بنا", href: "/contact" },
] as const;

export default function Navbar() {
  const [isVisible, setIsVisible] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const lastScrollY = useRef(0);
  const { openContactModal } = useContactModal();

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 50) {
        setIsVisible(true);
      } else if (Math.abs(y - lastScrollY.current) > 10) {
        setIsVisible(y < lastScrollY.current);
      }
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const showBar = isVisible || isMobileMenuOpen;

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-50 font-cairo bg-transparent border-b border-transparent",
        "transition-transform duration-300 ease-in-out",
        showBar ? "translate-y-0" : "-translate-y-full",
      )}
    >
      <div className="mx-auto flex h-[60px] max-w-[1600px] items-center gap-3 px-4 md:gap-5 md:px-8 lg:gap-8 lg:h-[68px]">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-baseline gap-0.5 select-none group"
          aria-label="RobinAnime"
        >
          <span className="text-xl font-black tracking-tight text-white transition-colors group-hover:text-zinc-100 md:text-2xl">
            Robin
          </span>
          <span className="text-xl font-black tracking-tight text-primary drop-shadow-[0_0_14px_rgba(136,8,8,0.45)] transition-[filter] group-hover:drop-shadow-[0_0_18px_rgba(136,8,8,0.55)] md:text-2xl">
            Anime
          </span>
        </Link>

        {/* Desktop nav links */}
        <nav className="hidden xl:flex items-center gap-1 shrink-0" aria-label="التنقل الرئيسي">
          {navLinks.map((link) => {
            const isContact = link.href === "/contact";
            const isActive = !isContact && pathname === link.href;

            if (isContact) {
              return (
                <button
                  key={link.name}
                  type="button"
                  onClick={openContactModal}
                  className={cn(
                    "px-3.5 py-2 rounded-lg text-[13px] font-bold whitespace-nowrap transition-colors",
                    "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  {link.name}
                </button>
              );
            }

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3.5 py-2 rounded-lg text-[13px] font-bold whitespace-nowrap transition-colors",
                  isActive ? "text-white" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Pill search — grows in the center on large screens */}
        <motion.div
          layout
          className="hidden sm:flex flex-1 min-w-0 max-w-xl mx-auto justify-center"
        >
          <SearchBar variant="navbar" className="w-full max-w-md" />
        </motion.div>

        {/* Mobile menu toggle */}
        <motion.div layout className="flex shrink-0 items-center ms-auto xl:ms-0">
          <button
            type="button"
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full lg:hidden",
              "border border-white/15 bg-zinc-900/40 text-zinc-200 hover:text-white hover:border-white/25",
            )}
            onClick={() => setIsMobileMenuOpen((o) => !o)}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? "إغلاق القائمة" : "فتح القائمة"}
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </motion.div>
      </div>

      {/* Mobile / tablet drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-white/10 bg-zinc-950/90 backdrop-blur-2xl xl:hidden"
          >
            <div className="space-y-5 px-4 py-5 md:px-8">
              <SearchBar variant="navbar" className="w-full sm:hidden" />

              <nav className="flex flex-col gap-1" aria-label="التنقل — جوال">
                {navLinks.map((link) => {
                  const isContact = link.href === "/contact";
                  const isActive = !isContact && pathname === link.href;

                  if (isContact) {
                    return (
                      <button
                        key={link.name}
                        type="button"
                        onClick={() => {
                          openContactModal();
                          setIsMobileMenuOpen(false);
                        }}
                        className={cn(
                          "w-full rounded-xl px-4 py-3 text-start text-[15px] font-bold transition-colors text-zinc-400 hover:bg-white/5 hover:text-zinc-100",
                        )}
                      >
                        {link.name}
                      </button>
                    );
                  }

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "rounded-xl px-4 py-3 text-[15px] font-bold transition-colors",
                        isActive
                          ? "bg-primary/15 text-white border border-primary/25"
                          : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100",
                      )}
                    >
                      {link.name}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
