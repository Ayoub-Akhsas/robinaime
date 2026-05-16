"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const MAIL_TO = "ayoubakhsas2002@gmail.com";

interface ContactUsModalProps {
  open: boolean;
  onClose: () => void;
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-zinc-900/80 px-4 py-3 text-sm text-white placeholder:text-zinc-600 " +
  "outline-none transition-all focus:border-primary/50 focus:ring-2 focus:ring-primary/20";

export default function ContactUsModal({ open, onClose }: ContactUsModalProps) {
  const formId = useId();
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [number, setNumber] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setName("");
      setNickname("");
      setEmail("");
      setNumber("");
      setMessage("");
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = `[RobinAnime] رسالة اتصال جديدة من ${name}`;
    const body =
      `الاسم: ${name}\n` +
      `اللقب: ${nickname}\n` +
      `البريد: ${email}\n` +
      `الهاتف: ${number}\n\n` +
      `الرسالة:\n` +
      message;

    const href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
    onClose();
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            aria-label="إغلاق"
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${formId}-title`}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={cn(
              "relative z-10 w-full max-w-lg rounded-2xl border border-white/10 bg-[#0c0c0f] shadow-[0_0_60px_rgba(136,8,8,0.25)]",
              "font-cairo",
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div>
                <h2 id={`${formId}-title`} className="text-xl font-black text-white tracking-tight">
                  تواصل معنا
                </h2>
                <p className="mt-1 text-xs text-zinc-500 leading-relaxed" dir="rtl">
                  سنفتح عميل البريد لإرسال رسالتك — لا نخزن بياناتك على الخادم.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-xl border border-white/10 bg-zinc-900/80 p-2 text-zinc-400 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-white"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6" dir="rtl">
              <div>
                <label htmlFor={`${formId}-name`} className="mb-1.5 block text-xs font-bold text-zinc-400">
                  الاسم الكامل <span className="text-primary">*</span>
                </label>
                <input
                  id={`${formId}-name`}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="أدخل اسمك الكامل"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor={`${formId}-nick`} className="mb-1.5 block text-xs font-bold text-zinc-400">
                  اللقب
                </label>
                <input
                  id={`${formId}-nick`}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="اللقب أو الاسم المستعار (اختياري)"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor={`${formId}-email`} className="mb-1.5 block text-xs font-bold text-zinc-400">
                  البريد الإلكتروني <span className="text-primary">*</span>
                </label>
                <input
                  id={`${formId}-email`}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  dir="ltr"
                  className={cn(inputClass, "text-left")}
                />
              </div>

              <div>
                <label htmlFor={`${formId}-tel`} className="mb-1.5 block text-xs font-bold text-zinc-400">
                  رقم الهاتف
                </label>
                <input
                  id={`${formId}-tel`}
                  type="tel"
                  inputMode="tel"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="+966 …"
                  dir="ltr"
                  className={cn(inputClass, "text-left")}
                />
              </div>

              <div>
                <label htmlFor={`${formId}-msg`} className="mb-1.5 block text-xs font-bold text-zinc-400">
                  الرسالة <span className="text-primary">*</span>
                </label>
                <textarea
                  id={`${formId}-msg`}
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="اكتب رسالتك هنا…"
                  className={cn(inputClass, "min-h-[6.5rem] resize-y")}
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  className={cn(
                    "flex-1 min-w-[8rem] rounded-xl bg-primary px-5 py-3 text-sm font-black text-white",
                    "shadow-[0_0_24px_rgba(136,8,8,0.4)] transition-all hover:bg-primary-400 hover:shadow-[0_0_28px_rgba(136,8,8,0.55)]",
                  )}
                >
                  إرسال عبر البريد
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-white/15 bg-transparent px-5 py-3 text-sm font-bold text-zinc-300 hover:border-white/30 hover:bg-white/5 hover:text-white"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
