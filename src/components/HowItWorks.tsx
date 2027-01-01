"use client";

import { motion } from "framer-motion";
import { MessageCircle, ScanSearch, ShoppingBag } from "lucide-react";

const steps = [
  {
    icon: MessageCircle,
    title: "Tell us about your skin",
    body: "Describe what you're dealing with in your own words. A photo is optional, and you stay in control.",
  },
  {
    icon: ScanSearch,
    title: "We match it to real products",
    body: "Our advisor checks your skin type, sensitivities and concerns against what we actually stock.",
  },
  {
    icon: ShoppingBag,
    title: "Shop with confidence",
    body: "Add what suits you to your cart, or ask the advisor to. A real person is one message away.",
  },
];

export default function HowItWorks() {
  return (
    <section className="bg-surface-canvas px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="brand-eyebrow">How it works</p>
          <h2 className="mt-3 font-serif text-4xl font-medium text-ink-900 md:text-5xl">
            Gentle, private and honest
          </h2>
        </motion.div>

        <div className="relative mt-16 grid gap-6 md:grid-cols-3">
          <motion.div
            aria-hidden
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.4, delay: 0.3, ease: "easeInOut" }}
            style={{ originX: 0 }}
            className="absolute left-[16%] right-[16%] top-9 hidden h-px bg-brand-200 md:block"
          />
          {steps.map(({ icon: Icon, title, body }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.15 }}
              className="relative text-center"
            >
              <span className="relative mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full border border-brand-200 bg-surface text-brand-600 shadow-sm">
                <Icon size={28} />
                <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-xs font-semibold text-white">
                  {i + 1}
                </span>
              </span>
              <h3 className="mt-6 font-serif text-2xl text-ink-900">{title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-ink-600">{body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
