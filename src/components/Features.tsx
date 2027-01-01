"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Truck, Sparkles } from "lucide-react";

const features = [
  {
    icon: Sparkles,
    title: "Curated, not crowded",
    description: "Every product is chosen for quality and safety, so there's less to second-guess.",
  },
  {
    icon: Truck,
    title: "Discreet, reliable delivery",
    description: "Delivered quickly and privately to your door.",
  },
  {
    icon: ShieldCheck,
    title: "Your privacy, protected",
    description: "Secure checkout, and what you share with our advisor stays between us.",
  },
];

export default function Features() {
  return (
    <section className="bg-surface px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-14 text-center font-serif text-4xl font-medium text-ink-900 md:text-5xl"
        >
          Why choose BRAMA
        </motion.h2>
        <div className="grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.15 }}
              whileHover={{ y: -6 }}
              className="rounded-3xl border border-ink-200 bg-surface-canvas p-8 transition-shadow duration-300 hover:shadow-lg hover:shadow-brand-900/10"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                <Icon size={22} />
              </span>
              <h3 className="mt-5 font-serif text-xl text-ink-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
