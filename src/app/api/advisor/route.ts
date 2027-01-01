import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { z } from "zod";
import { runAdvisor } from "@/lib/advisor/agent";
import { SKIN_CONCERNS, SKIN_TYPES } from "@/lib/skin-attributes";
import type { AdvisorEvent, ChatMessage, SkinProfile } from "@/lib/types";

// Simple in-memory rate limit. Fine for a single instance; move to
// Redis/upstash if you scale horizontally.
const RATE_LIMIT = 15;
const WINDOW_MS = 5 * 60 * 1000;
const hits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  const limited = recent.length >= RATE_LIMIT;
  if (!limited) recent.push(now);
  hits.set(key, recent);
  return limited;
}

const MAX_IMAGE_CHARS = 5 * 1024 * 1024;
const MAX_MESSAGES = 30;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const ProfileSchema = z.object({
  skinType: z.enum(SKIN_TYPES.map((t) => t.value) as [string, ...string[]]),
  concerns: z.array(z.enum(SKIN_CONCERNS.map((c) => c.value) as [string, ...string[]])).max(9),
  sensitivities: z.array(z.string().max(100)).max(20),
  confidence: z.enum(["high", "medium", "low"]),
  needsMoreInfo: z.boolean(),
  reasoning: z.string().max(300),
});

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (isRateLimited(userId ?? `ip:${ip}`)) {
      return bad("You're sending messages too quickly. Please wait a few minutes.", 429);
    }

    const body = (await req.json()) as { messages?: unknown; profile?: unknown };
    if (!Array.isArray(body.messages) || body.messages.length === 0) return bad("messages array is required");
    if (body.messages.length > MAX_MESSAGES) return bad("Conversation too long. Please start a new chat.");

    const messages: ChatMessage[] = [];
    for (const m of body.messages) {
      if (!m || typeof m !== "object") return bad("Invalid messages payload");
      const msg = m as Record<string, unknown>;
      if ((msg.role !== "user" && msg.role !== "assistant") || typeof msg.content !== "string") {
        return bad("Invalid messages payload");
      }
      if (msg.content.length > 4000) return bad("Message too long");
      if (msg.role === "user" && typeof msg.imageBase64 === "string") {
        if (!ACCEPTED_IMAGE_TYPES.includes(msg.imageMediaType as string)) return bad("Unsupported image type");
        if (msg.imageBase64.length > MAX_IMAGE_CHARS) return bad("Image too large. Please upload one under 5MB.", 413);
      }
      messages.push(m as ChatMessage);
    }
    if (messages[messages.length - 1].role !== "user") return bad("Invalid messages payload");

    const parsedProfile = body.profile ? ProfileSchema.safeParse(body.profile) : null;
    const profile = parsedProfile?.success ? (parsedProfile.data as SkinProfile) : null;

    let emailPromise: Promise<string | null> | null = null;
    const getUserEmail = () =>
      (emailPromise ??= userId
        ? currentUser().then((u) => u?.primaryEmailAddress?.emailAddress?.toLowerCase() ?? null)
        : Promise.resolve(null));

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const emit = (event: AdvisorEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        try {
          await runAdvisor({ messages, profile, getUserEmail, emit });
        } catch (err) {
          console.error("[advisor]", err);
          const status = (err as { status?: number })?.status;
          if (status === 401) console.error("[advisor] ANTHROPIC_API_KEY was rejected. Check it in the environment.");
          emit({
            type: "error",
            message:
              status === 401 || status === 403
                ? "Our skin advisor is temporarily unavailable. Please try again later."
                : "Something went wrong. Please try again.",
          });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[advisor]", err);
    const status = (err as { status?: number })?.status;
    if (status === 401) console.error("[advisor] ANTHROPIC_API_KEY was rejected. Check it in the environment.");
    return bad(
      status === 401 || status === 403
        ? "Our skin advisor is temporarily unavailable. Please try again later."
        : "Something went wrong. Please try again.",
      status === 401 || status === 403 ? 502 : 500
    );
  }
}
