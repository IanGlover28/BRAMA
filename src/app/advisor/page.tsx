import type { Metadata } from "next";
import AdvisorExperience from "@/components/advisor/advisor-experience";

export const metadata: Metadata = {
  title: "Skin Advisor",
  description:
    "A private, judgement-free conversation about your skin. Tell our advisor what you're dealing with and get products from BRAMA that genuinely suit you.",
};

export default function AdvisorPage() {
  return <AdvisorExperience />;
}
