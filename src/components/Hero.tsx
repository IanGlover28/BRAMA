"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Lock, ShieldCheck, Sparkles } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

const CHAT = [
  { from: "you", text: "My skin is oily but my cheeks feel tight." },
  { from: "advisor", text: "That sounds like combination skin that's missing hydration. Any allergies I should know about?" },
  { from: "you", text: "Fragrance irritates me." },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-surface-canvas to-surface-canvas px-6 pb-20 pt-44">
      {/* Drifting colour washes */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="animate-float absolute -left-24 top-24 h-80 w-80 rounded-full bg-brand-200/60 blur-3xl" />
        <div className="animate-float-slow absolute right-0 top-10 h-96 w-96 rounded-full bg-accent-100 blur-3xl" />
        <div className="animate-float absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-brand-100 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease }}
            className="brand-eyebrow"
          >
            BRAMA Cosmetics
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 0.1 }}
            className="mt-4 font-serif text-5xl font-medium leading-[1.05] text-ink-900 md:text-7xl"
          >
            Skincare advice you can <span className="italic text-brand-600">trust</span>.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 0.25 }}
            className="mt-6 max-w-xl text-lg text-ink-600"
          >
            Talk privately with our AI skin advisor about what your skin is going through, and
            get only the products that truly suit you.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 0.4 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/advisor"
              className="group inline-flex items-center gap-2 rounded-full bg-brand-600 px-7 py-4 text-sm font-semibold uppercase tracking-widest text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700"
            >
              Talk to our advisor
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/products"
              className="rounded-full border border-ink-300 px-7 py-4 text-sm font-semibold uppercase tracking-widest text-ink-800 transition hover:border-brand-400 hover:bg-brand-50"
            >
              Shop all
            </Link>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.7 }}
            className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-600"
          >
            <li className="flex items-center gap-2"><Lock size={15} className="text-brand-600" /> Private conversations</li>
            <li className="flex items-center gap-2"><ShieldCheck size={15} className="text-brand-600" /> Photos never stored</li>
            <li className="flex items-center gap-2"><Sparkles size={15} className="text-brand-600" /> Only products that fit</li>
          </motion.ul>
        </div>

        {/* Live preview of the advisor */}
        <motion.div
          initial={{ opacity: 0, y: 40, rotate: 1.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 1, ease, delay: 0.35 }}
          className="relative"
        >
          <div className="rounded-3xl border border-ink-200 bg-surface/90 p-5 shadow-2xl shadow-brand-900/10 backdrop-blur">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium text-ink-800">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                <Sparkles size={16} />
              </span>
              BRAMA Skin Advisor
              <span className="ml-auto flex items-center gap-1.5 text-xs font-normal text-brand-600">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" /> online
              </span>
            </div>
            <div className="space-y-3">
              {CHAT.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.5, ease, delay: 1 + i * 1.1 }}
                  className={m.from === "you" ? "flex justify-end" : "flex justify-start"}
                >
                  <p
                    className={
                      m.from === "you"
                        ? "max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-sm text-white"
                        : "max-w-[85%] rounded-2xl rounded-bl-md bg-ink-100 px-4 py-2.5 text-sm text-ink-800"
                    }
                  >
                    {m.text}
                  </p>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease, delay: 4.4 }}
                className="rounded-2xl border border-brand-200 bg-brand-50 p-3 text-sm text-ink-800"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Picked for you</p>
                <p className="mt-1">Fragrance-free hydrating cleanser and a light barrier cream.</p>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
