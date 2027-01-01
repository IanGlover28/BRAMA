import type Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/prisma";
import { SKIN_CONCERNS, SKIN_TYPES } from "@/lib/skin-attributes";
import type { AdvisorCartAdd, AdvisorProduct, SkinConcern, SkinProfile, SkinType } from "@/lib/types";

const SKIN_TYPE_VALUES = SKIN_TYPES.map((t) => t.value);
const CONCERN_VALUES = SKIN_CONCERNS.map((c) => c.value);

export const ADVISOR_TOOLS: Anthropic.Tool[] = [
  {
    name: "update_skin_profile",
    description:
      "Save your current understanding of the customer's skin. Call it once you have a reasonable picture, and again whenever they correct or add something.",
    input_schema: {
      type: "object",
      properties: {
        skin_type: { type: "string", enum: SKIN_TYPE_VALUES },
        concerns: { type: "array", items: { type: "string", enum: CONCERN_VALUES } },
        sensitivities: {
          type: "array",
          items: { type: "string" },
          description: "Allergies, reactions, pregnancy/breastfeeding, or ingredients to avoid, as the customer reported.",
        },
        confidence: { type: "string", enum: ["high", "medium", "low"] },
        notes: { type: "string", description: "One sentence on what this is based on." },
      },
      required: ["skin_type", "concerns", "sensitivities", "confidence"],
    },
  },
  {
    name: "search_products",
    description:
      "Search BRAMA's in-stock catalog. Give skin_type and/or concerns to find products tagged as suitable, or a free-text query / category to browse. Results are candidates only; the customer sees nothing until you call recommend_products.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free text matched against name, brand, description and category." },
        category: { type: "string" },
        skin_type: { type: "string", enum: SKIN_TYPE_VALUES },
        concerns: { type: "array", items: { type: "string", enum: CONCERN_VALUES } },
        avoid: { type: "array", items: { type: "string" }, description: "Things the customer must avoid, e.g. fragrance, pregnancy." },
        max_price: { type: "number" },
        limit: { type: "integer", minimum: 1, maximum: 8 },
      },
    },
  },
  {
    name: "recommend_products",
    description: "Show 1 to 4 products to the customer as recommendation cards, each with a one-sentence reason.",
    input_schema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          minItems: 1,
          maxItems: 4,
          items: {
            type: "object",
            properties: {
              product_id: { type: "string" },
              reason: { type: "string", description: "One sentence on why it suits this customer." },
            },
            required: ["product_id", "reason"],
          },
        },
      },
      required: ["items"],
    },
  },
  {
    name: "suggest_replies",
    description:
      "Offer 2 to 4 tappable quick replies for the customer's likely answers to your question (each under 6 words). Call it after your message when a short answer is expected. The customer can always type instead.",
    input_schema: {
      type: "object",
      properties: { options: { type: "array", minItems: 2, maxItems: 4, items: { type: "string" } } },
      required: ["options"],
    },
  },
  {
    name: "add_to_cart",
    description: "Add a product to the customer's cart. Only when they clearly ask or agree. Does not check out.",
    input_schema: {
      type: "object",
      properties: {
        product_id: { type: "string" },
        quantity: { type: "integer", minimum: 1, maximum: 5 },
      },
      required: ["product_id"],
    },
  },
  {
    name: "get_order_status",
    description: "Get the signed-in customer's most recent orders (status, total, items, dates).",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "hand_off_to_team",
    description:
      "Send the conversation to the BRAMA team when the customer wants a person, has a complaint, refund or delivery problem, or you cannot help. Requires the customer to be signed in.",
    input_schema: {
      type: "object",
      properties: {
        summary: { type: "string", description: "What the customer needs, in two or three sentences, for the team." },
        urgency: { type: "string", enum: ["normal", "urgent"] },
      },
      required: ["summary"],
    },
  },
];

/** Everything the agent produces for the UI besides its text reply. */
export interface AdvisorState {
  profile: SkinProfile | null;
  products: AdvisorProduct[];
  cartAdds: AdvisorCartAdd[];
  handedOff: boolean;
  suggestions: string[];
}

export interface ToolContext {
  state: AdvisorState;
  getUserEmail: () => Promise<string | null>;
}

type ProductRow = Awaited<ReturnType<typeof prisma.product.findMany>>[number];

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strList = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 20) : [];

function compact(p: ProductRow) {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    price: p.price,
    description: p.description.slice(0, 220),
    skin_types: p.skinTypes,
    concerns: p.concerns,
    key_ingredients: p.keyIngredients,
    avoid_if: p.contraindications,
    in_stock: p.stock,
    tagged_for_skin: p.skinTypes.length > 0,
  };
}

function conflicts(p: ProductRow, avoid: string[]) {
  return p.contraindications.some((c) => {
    const cl = c.toLowerCase();
    return avoid.some((a) => a.includes(cl) || cl.includes(a));
  });
}

async function searchProducts(input: Record<string, unknown>) {
  const query = str(input.query, 80);
  const category = str(input.category, 60).toLowerCase();
  const skinType = SKIN_TYPE_VALUES.includes(input.skin_type as SkinType) ? (input.skin_type as SkinType) : null;
  const concerns = strList(input.concerns).filter((c): c is SkinConcern => CONCERN_VALUES.includes(c as SkinConcern));
  const avoid = strList(input.avoid);
  const maxPrice = typeof input.max_price === "number" && input.max_price > 0 ? input.max_price : null;
  const limit = Math.min(Math.max(Math.floor(Number(input.limit) || 5), 1), 8);
  const skinMode = skinType !== null || concerns.length > 0;

  const rows = await prisma.product.findMany({
    where: {
      stock: { gt: 0 },
      ...(category ? { category } : {}),
      ...(maxPrice ? { price: { lte: maxPrice } } : {}),
      ...(skinMode ? { skinTypes: { isEmpty: false } } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" as const } },
              { brand: { contains: query, mode: "insensitive" as const } },
              { description: { contains: query, mode: "insensitive" as const } },
              { category: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    take: 60,
  });

  const scored = rows
    .filter((p) => !conflicts(p, avoid))
    .map((p) => ({
      p,
      score:
        (skinType && p.skinTypes.includes(skinType) ? 3 : 0) +
        concerns.filter((c) => p.concerns.includes(c)).length * 2,
    }))
    .filter((x) => !skinMode || x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    count: scored.length,
    products: scored.map((x) => compact(x.p)),
    note:
      scored.length === 0
        ? "No matching in-stock products. Be honest with the customer; try a broader search or offer to involve the team."
        : undefined,
  };
}

async function recommendProducts(input: Record<string, unknown>, ctx: ToolContext) {
  const items = Array.isArray(input.items) ? input.items.slice(0, 4) : [];
  const wanted = items
    .map((i) => ({ id: str((i as Record<string, unknown>)?.product_id, 60), reason: str((i as Record<string, unknown>)?.reason, 240) }))
    .filter((i) => i.id);
  const rows = await prisma.product.findMany({ where: { id: { in: wanted.map((w) => w.id) }, stock: { gt: 0 } } });
  const byId = new Map(rows.map((r) => [r.id, r]));

  const shown: AdvisorProduct[] = [];
  const unknown: string[] = [];
  for (const w of wanted) {
    const row = byId.get(w.id);
    if (!row) {
      unknown.push(w.id);
      continue;
    }
    shown.push({
      id: row.id,
      name: row.name,
      price: row.price,
      image: row.image,
      reason: w.reason,
      concerns: row.concerns as SkinConcern[],
    });
  }
  ctx.state.products = shown;
  return unknown.length
    ? { shown: shown.length, error: `Unknown or out-of-stock product ids: ${unknown.join(", ")}` }
    : { shown: shown.length };
}

async function addToCart(input: Record<string, unknown>, ctx: ToolContext) {
  const id = str(input.product_id, 60);
  const quantity = Math.min(Math.max(Math.floor(Number(input.quantity) || 1), 1), 5);
  const row = await prisma.product.findUnique({ where: { id } });
  if (!row || row.stock <= 0) return { error: "That product is unknown or out of stock." };
  const qty = Math.min(quantity, row.stock);
  ctx.state.cartAdds.push({ id: row.id, name: row.name, price: row.price, image: row.image, quantity: qty });
  return { added: row.name, quantity: qty };
}

async function getOrderStatus(ctx: ToolContext) {
  const email = await ctx.getUserEmail();
  if (!email) return { error: "not_signed_in" };
  const orders = await prisma.order.findMany({
    where: { user: { email } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  return {
    orders: orders.map((o) => ({
      reference: o.reference,
      status: o.status,
      total: o.total,
      placed: o.createdAt.toISOString().slice(0, 10),
      paid: o.paidAt ? o.paidAt.toISOString().slice(0, 10) : null,
      items: Array.isArray(o.items)
        ? (o.items as unknown[]).slice(0, 8).map((i) => {
            const it = i as Record<string, unknown>;
            return { name: it?.name, quantity: it?.quantity };
          })
        : [],
    })),
  };
}

async function handOff(input: Record<string, unknown>, ctx: ToolContext) {
  const email = await ctx.getUserEmail();
  if (!email) return { error: "not_signed_in" };
  if (ctx.state.handedOff) return { ok: true, note: "Already sent in this conversation." };
  const summary = str(input.summary, 1500);
  if (!summary) return { error: "A summary is required." };
  const urgent = input.urgency === "urgent";
  await prisma.message.create({
    data: {
      email,
      sender: "customer",
      subject: `${urgent ? "[Urgent] " : ""}Skin advisor hand-off`,
      body: summary + (ctx.state.profile ? `\n\nSkin profile: ${JSON.stringify(ctx.state.profile)}` : ""),
    },
  });
  ctx.state.handedOff = true;
  return { ok: true };
}

export async function executeTool(
  name: string,
  input: Record<string, unknown>,
  ctx: ToolContext
): Promise<unknown> {
  switch (name) {
    case "update_skin_profile": {
      const skinType = SKIN_TYPE_VALUES.includes(input.skin_type as SkinType) ? (input.skin_type as SkinType) : null;
      if (!skinType) return { error: "Invalid skin_type." };
      ctx.state.profile = {
        skinType,
        concerns: strList(input.concerns).filter((c): c is SkinConcern => CONCERN_VALUES.includes(c as SkinConcern)),
        sensitivities: strList(input.sensitivities),
        confidence: ["high", "medium", "low"].includes(input.confidence as string) ? (input.confidence as SkinProfile["confidence"]) : "medium",
        needsMoreInfo: false,
        reasoning: str(input.notes, 300),
      };
      return { saved: true };
    }
    case "search_products":
      return searchProducts(input);
    case "recommend_products":
      return recommendProducts(input, ctx);
    case "suggest_replies": {
      ctx.state.suggestions = (Array.isArray(input.options) ? input.options : [])
        .filter((o): o is string => typeof o === "string" && o.trim().length > 0)
        .map((o) => o.trim().slice(0, 60))
        .slice(0, 4);
      return { shown: ctx.state.suggestions.length };
    }
    case "add_to_cart":
      return addToCart(input, ctx);
    case "get_order_status":
      return getOrderStatus(ctx);
    case "hand_off_to_team":
      return handOff(input, ctx);
    default:
      return { error: `Unknown tool ${name}` };
  }
}
