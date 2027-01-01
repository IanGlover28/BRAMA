"use client";

import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import CategorySection from "@/components/CategorySection";
import FeaturedProducts from "@/components/FeaturedProducts";
import Features from "@/components/Features";
import CTA from "@/components/CTA";

export default function BramaLanding() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <CategorySection />
      <FeaturedProducts />
      <Features />
      <CTA />
    </>
  );
}
