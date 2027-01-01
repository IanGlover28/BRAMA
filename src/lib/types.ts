// lib/types.ts

export type SkinType = "oily" | "dry" | "combination" | "normal" | "sensitive";

export type SkinConcern =
  | "acne"
  | "hyperpigmentation"
  | "fine_lines_aging"
  | "dullness"
  | "large_pores"
  | "redness_irritation"
  | "dehydration"
  | "uneven_texture"
  | "dark_circles";

// Structured output we force Claude to return via tool use.
// Keep this in sync with the tool schema in anthropic-client.ts.
export interface SkinProfile {
  skinType: SkinType;
  concerns: SkinConcern[];
  sensitivities: string[]; // free text, e.g. "reports reacting to fragrance"
  confidence: "high" | "medium" | "low";
  needsMoreInfo: boolean;
  clarifyingQuestion?: string;
  reasoning: string; // short internal note, not necessarily shown to user verbatim
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  imageBase64?: string; // only present on user turns that include an upload
  imageMediaType?: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
}

export interface AdvisorProduct {
  id: string;
  name: string;
  price: number;
  image: string;
  reason: string;
  concerns: SkinConcern[];
}

export interface AdvisorCartAdd {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface AdvisorResponse {
  reply: string;
  profile: SkinProfile | null;
  products: AdvisorProduct[];
  cartAdds: AdvisorCartAdd[];
  handedOff: boolean;
}

export type AdvisorEvent =
  | { type: "status"; text: string }
  | { type: "text"; delta: string }
  | { type: "profile"; profile: SkinProfile }
  | { type: "products"; products: AdvisorProduct[] }
  | { type: "cart"; items: AdvisorCartAdd[] }
  | { type: "suggestions"; items: string[] }
  | { type: "handoff" }
  | { type: "done" }
  | { type: "error"; message: string };
