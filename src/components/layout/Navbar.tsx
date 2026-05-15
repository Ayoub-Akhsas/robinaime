"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import SearchBar from "../ui/SearchBar";

export default function Navbar() {
  const [isVisible, setIsVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const scrollThreshold = 10;

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsAtTop(currentScrollY < 10);

      if (currentScrollY < 50) {
        setIsVisible(true);
      } else {
        if (Math.abs(currentScrollY - lastScrollY) > scrollThreshold) {
          setIsVisible(currentScrollY < lastScrollY);
        }
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const navLinks = [
    { name: "الرئيسية", href: "/" },
    { name: "قائمة الأنمي", href: "/anime-list" },
    { name: "أفلام الأنمي", href: "/anime-movies" },
    { name: "أنميات الموسم", href: "/seasonal" },
    { name: "مواعيد الحلقات", href: "/schedule" },
    { name: "اتصل بنا", href: "/contact" },
  ];

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out font-cairo",
        isVisible ? "translate-y-0" : "-translate-y-full",
        isAtTop ? "bg-transparent border-transparent" : "bg-black/40 backdrop-blur-md border-b border-white/5"
      )}
    >
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          <Link href="/" className="flex items-center gap-0.5 group shrink-0 select-none" aria-label="RobinAnime">
            <span className="text-xl md:text-2xl font-black tracking-tight text-white leading-none group-hover:text-zinc-100 transition-colors">
              Robin
            </span>
            <span className="text-xl md:text-2xl font-black tracking-tight text-primary leading-none drop-shadow-[0_0_14px_rgba(136,8,8,0.45)] group-hover:drop-shadow-[0_0_18px_rgba(136,8,8,0.55)] transition-[filter]">
              Anime
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-6 h-full">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={cn(
                    "relative h-full flex items-center text-sm font-bold transition-colors hover:text-primary",
                    isActive ? "text-primary" : "text-zinc-200"
                  )}
                >
                  {link.name}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary shadow-[0_0_8px_rgba(136,8,8,0.7)]"
                      initial={false}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block">
              <SearchBar />
            </div>

            <div className="hidden md:block w-[1px] h-4 bg-white/20" />

            <button
              className="lg:hidden p-2 text-zinc-100 hover:text-white"
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-zinc-950/95 backdrop-blur-2xl border-t border-white/5 overflow-hidden"
          >
            <div className="p-6 flex flex-col gap-4">
              <div className="mb-4">
                <SearchBar />
              </div>

              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={cn(
                    "text-lg font-bold p-2 transition-colors",
                    pathname === link.href ? "text-primary" : "text-zinc-400"
                  )}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
