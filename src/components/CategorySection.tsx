"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const categories = [
  {
    title: "Lip Care",
    slug: "lipcare",
    image: "/categories/lipcare.jpg",
    description: "Balms and butters that keep lips soft.",
  },
  {
    title: "Skincare & Wellness",
    slug: "skincare",
    image: "/categories/skin.jpg",
    description: "Cleansers, serums and creams for every skin type.",
  },
  {
    title: "Makeup & Accessories",
    slug: "makeup",
    image: "/categories/makeup.jpg",
    description: "Everything to finish your look.",
  },
];

export default function CategorySection() {
  return (
    <section className="bg-surface px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-14 text-center"
        >
          <p className="brand-eyebrow">Shop by category</p>
          <h2 className="mt-3 font-serif text-4xl font-medium text-ink-900 md:text-5xl">
            Find your essentials
          </h2>
        </motion.div>

        <div className="grid gap-8 md:grid-cols-3">
          {categories.map((cat, index) => (
            <motion.div
              key={cat.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: index * 0.15 }}
            >
              <Link
                href={`/products?category=${cat.slug}`}
                className="group block overflow-hidden rounded-3xl border border-ink-200 bg-surface-canvas transition duration-500 hover:-translate-y-1.5 hover:border-brand-300 hover:shadow-xl hover:shadow-brand-900/10"
              >
                <div className="overflow-hidden bg-brand-50">
                  <Image
                    src={cat.image}
                    alt={cat.title}
                    width={400}
                    height={300}
                    className="h-56 w-full object-contain transition duration-700 group-hover:scale-110"
                  />
                </div>
                <div className="flex items-start justify-between gap-4 p-6">
                  <div>
                    <h3 className="font-serif text-2xl text-ink-900">{cat.title}</h3>
                    <p className="mt-1 text-sm text-ink-600">{cat.description}</p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink-200 text-ink-700 transition duration-300 group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-white">
                    <ArrowUpRight size={18} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
