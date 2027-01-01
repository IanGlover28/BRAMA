import Anthropic from "@anthropic-ai/sdk";
import type { AdvisorEvent, ChatMessage, SkinProfile } from "@/lib/types";
import { buildSystemPrompt } from "./prompt";
import { ADVISOR_TOOLS, executeTool, type AdvisorState, type ToolContext } from "./tools";

const MODEL = "claude-sonnet-5-5";
const MAX_STEPS = 6;
const FALLBACK_REPLY = "Sorry, I got a little tangled there. Could you say that again?";

const STATUS_TEXT: Record<string, string> = {
  update_skin_profile: "Noting down your skin profile…",
  search_products: "Looking through our catalog…",
  recommend_products: "Picking the best matches for you…",
  add_to_cart: "Adding to your cart…",
  get_order_status: "Checking your orders…",
  hand_off_to_team: "Passing this to our team…",
};

type Messages = Pick<Anthropic, "messages">;

function toAnthropicMessages(messages: ChatMessage[]): Anthropic.MessageParam[] {
  return messages.map((m) => {
    if (m.role === "user" && m.imageBase64) {
      return {
        role: "user" as const,
        content: [
          {
            type: "image" as const,
            source: {
              type: "base64" as const,
              media_type: m.imageMediaType ?? "image/jpeg",
              data: m.imageBase64,
            },
          },
          { type: "text" as const, text: m.content },
        ],
      };
    }
    return { role: m.role, content: m.content };
  });
}

export interface RunAdvisorInput {
  messages: ChatMessage[];
  profile: SkinProfile | null;
  getUserEmail: () => Promise<string | null>;
  emit: (event: AdvisorEvent) => void;
  client?: Messages;
  run?: typeof executeTool;
}

/** Runs the advisor loop, streaming text and state changes through `emit`. */
export async function runAdvisor({
  messages,
  profile,
  getUserEmail,
  emit,
  client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
  run = executeTool,
}: RunAdvisorInput): Promise<void> {
  const state: AdvisorState = { profile, products: [], cartAdds: [], handedOff: false, suggestions: [] };
  const ctx: ToolContext = { state, getUserEmail };
  const signedIn = (await getUserEmail()) !== null;
  const system = buildSystemPrompt({ signedIn, profileJson: profile ? JSON.stringify(profile) : null });

  const convo = toAnthropicMessages(messages);
  let wroteText = false;
  let sent = { profile, products: state.products, cart: 0, handedOff: false, suggestions: state.suggestions };

  const flush = () => {
    if (state.profile && state.profile !== sent.profile) emit({ type: "profile", profile: state.profile });
    if (state.products !== sent.products) emit({ type: "products", products: state.products });
    if (state.cartAdds.length > sent.cart) emit({ type: "cart", items: state.cartAdds.slice(sent.cart) });
    if (state.handedOff && !sent.handedOff) emit({ type: "handoff" });
    if (state.suggestions !== sent.suggestions) emit({ type: "suggestions", items: state.suggestions });
    sent = { profile: state.profile, products: state.products, cart: state.cartAdds.length, handedOff: state.handedOff, suggestions: state.suggestions };
  };

  for (let step = 0; step < MAX_STEPS; step++) {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 1024,
      system,
      tools: ADVISOR_TOOLS,
      messages: convo,
    });
    let stepText = false;
    stream.on("text", (delta: string) => {
      if (!stepText && wroteText) emit({ type: "text", delta: "\n\n" });
      stepText = true;
      wroteText = true;
      emit({ type: "text", delta });
    });
    const res = await stream.finalMessage();
    convo.push({ role: "assistant", content: res.content });

    const toolUses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (res.stop_reason !== "tool_use" || toolUses.length === 0) break;

    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const tu of toolUses) {
      const status = STATUS_TEXT[tu.name];
      if (status) emit({ type: "status", text: status });
      try {
        const out = await run(tu.name, (tu.input ?? {}) as Record<string, unknown>, ctx);
        results.push({ type: "tool_result", tool_use_id: tu.id, content: JSON.stringify(out) });
      } catch (err) {
        console.error(`[advisor] tool ${tu.name} failed`, err);
        results.push({
          type: "tool_result",
          tool_use_id: tu.id,
          content: JSON.stringify({ error: "That tool is unavailable right now." }),
          is_error: true,
        });
      }
    }
    convo.push({ role: "user", content: results });
    flush();
  }

  flush();
  if (!wroteText) emit({ type: "text", delta: FALLBACK_REPLY });
  emit({ type: "done" });
}
