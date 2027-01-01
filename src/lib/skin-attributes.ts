import type { SkinConcern, SkinType } from "./types";

export const SKIN_TYPES: { value: SkinType; label: string }[] = [
  { value: "oily", label: "Oily" },
  { value: "dry", label: "Dry" },
  { value: "combination", label: "Combination" },
  { value: "normal", label: "Normal" },
  { value: "sensitive", label: "Sensitive" },
];

export const SKIN_CONCERNS: { value: SkinConcern; label: string }[] = [
  { value: "acne", label: "Acne" },
  { value: "hyperpigmentation", label: "Dark spots" },
  { value: "fine_lines_aging", label: "Fine lines" },
  { value: "dullness", label: "Dullness" },
  { value: "large_pores", label: "Large pores" },
  { value: "redness_irritation", label: "Redness" },
  { value: "dehydration", label: "Dehydration" },
  { value: "uneven_texture", label: "Uneven texture" },
  { value: "dark_circles", label: "Dark circles" },
];

const SKIN_TYPE_VALUES: string[] = SKIN_TYPES.map((t) => t.value);
const SKIN_CONCERN_VALUES: string[] = SKIN_CONCERNS.map((c) => c.value);

export type SkinAttributeResult =
  | { ok: true; value: string[] }
  | { ok: false; error: string };

function parseList(
  input: unknown,
  label: string,
  allowed?: string[]
): SkinAttributeResult {
  if (!Array.isArray(input) || input.length > 30) {
    return { ok: false, error: `${label} must be a list.` };
  }
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== "string") return { ok: false, error: `${label} must be text.` };
    const v = item.trim().toLowerCase();
    if (!v) continue;
    if (v.length > 60) return { ok: false, error: `${label} entries are too long.` };
    if (allowed && !allowed.includes(v)) {
      return { ok: false, error: `Unknown ${label.toLowerCase()} "${v}".` };
    }
    if (!out.includes(v)) out.push(v);
  }
  return { ok: true, value: out };
}

export const parseSkinTypes = (v: unknown) => parseList(v, "Skin types", SKIN_TYPE_VALUES);
export const parseSkinConcerns = (v: unknown) => parseList(v, "Concerns", SKIN_CONCERN_VALUES);
export const parseFreeList = (v: unknown, label: string) => parseList(v, label);
