"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export default function CTA() {
  return (
    <section className="theme-fixed relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 px-6 py-24 text-center text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="animate-float absolute -left-20 top-0 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="animate-float-slow absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-accent-500/20 blur-3xl" />
      </div>
      <div className="relative">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mx-auto max-w-3xl font-serif text-4xl font-medium md:text-5xl"
        >
          Not sure where to start?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="mx-auto mt-5 max-w-xl text-lg text-brand-100"
        >
          Have a quiet, judgement-free chat with our skin advisor. It takes two minutes.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-10"
        >
          <Link
            href="/advisor"
            className="group inline-flex items-center gap-2 rounded-full bg-surface px-9 py-4 text-sm font-semibold uppercase tracking-widest text-brand-800 transition hover:bg-brand-50"
          >
            Start my consultation
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
