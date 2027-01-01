"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Camera, Check, Lock, RotateCcw, ShieldCheck, ShoppingBag, Sparkles, Trash2, X } from "lucide-react";
import ProductImage from "@/components/product-image";
import { useCartStore } from "@/hooks/use-cart-store";
import { SKIN_CONCERNS } from "@/lib/skin-attributes";
import type { AdvisorEvent, AdvisorProduct, ChatMessage, SkinProfile } from "@/lib/types";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ease = [0.22, 1, 0.36, 1] as const;

const GREETING_TEXT =
  "Hi, I'm your BRAMA skin advisor. Tell me what your skin has been doing lately, in your own words. There are no wrong answers, and a photo is completely optional.";

const STARTERS = [
  "My skin is oily and I keep breaking out",
  "I have dark spots I want to fade",
  "My skin feels dry and tight",
  "My skin reacts to a lot of products",
];

const TRUST_POINTS = [
  { icon: Lock, title: "Private by default", body: "Your chat isn't saved to your account, and BRAMA never stores photos." },
  { icon: Camera, title: "Photos are optional", body: "Add one only if you want to. It's used for this chat and nothing else." },
  { icon: ShieldCheck, title: "Honest advice", body: "We suggest products that suit you, not the most expensive ones. For medical skin conditions, see a dermatologist." },
];

interface UiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: number;
  image?: { base64: string; mediaType: string };
  products?: AdvisorProduct[];
  suggestions?: string[];
  notes?: string[];
  typewriter?: boolean;
  failed?: boolean;
}

const concernLabel = (v: string) => SKIN_CONCERNS.find((c) => c.value === v)?.label ?? v;
const uid = () => Math.random().toString(36).slice(2, 10);
const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function Avatar() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
      <Sparkles size={15} />
    </span>
  );
}

function TypingDots({ status }: { status: string | null }) {
  return (
    <div className="flex items-end gap-2" aria-label="The advisor is typing">
      <Avatar />
      <div>
        <div className="flex gap-1 rounded-2xl rounded-bl-md bg-ink-100 px-4 py-3.5">
          {[0, 1, 2].map((d) => (
            <motion.span
              key={d}
              className="h-1.5 w-1.5 rounded-full bg-ink-500"
              animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
            />
          ))}
        </div>
        <AnimatePresence mode="wait">
          {status && (
            <motion.p
              key={status}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-1 pl-1 text-xs text-ink-500"
            >
              {status}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Typewriter({ text, onTick }: { text: string; onTick: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = setTimeout(() => {
      setN((v) => Math.min(text.length, v + 2));
      onTick();
    }, 22);
    return () => clearTimeout(t);
  }, [n, text, onTick]);
  return <>{text.slice(0, n)}</>;
}

function ProductCard({ p, index }: { p: AdvisorProduct; index: number }) {
  const addToCart = useCartStore((s) => s.addToCart);
  const [added, setAdded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease, delay: index * 0.12 }}
      className="flex w-[15.5rem] shrink-0 flex-col overflow-hidden rounded-2xl border border-ink-200 bg-surface"
    >
      <Link href={`/products/${p.id}`} className="block">
        <div className="relative h-32 bg-brand-50">
          <ProductImage src={p.image} alt={p.name} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-3">
        <Link href={`/products/${p.id}`} className="truncate text-sm font-medium text-ink-900 hover:text-brand-700">
          {p.name}
        </Link>
        <p className="text-sm text-brand-600">₵{p.price.toFixed(2)}</p>
        <p className="mt-1 line-clamp-3 flex-1 text-xs text-ink-600">{p.reason}</p>
        <button
          onClick={() => {
            addToCart({ id: p.id, name: p.name, price: p.price, image: p.image });
            setAdded(true);
            setTimeout(() => setAdded(false), 1800);
          }}
          className="mt-3 flex items-center justify-center gap-1.5 rounded-full bg-brand-600 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
        >
          {added ? <Check size={14} /> : <ShoppingBag size={14} />}
          {added ? "Added" : "Add to cart"}
        </button>
      </div>
    </motion.div>
  );
}

export default function AdvisorExperience() {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [greeting, setGreeting] = useState<"typing" | "done">("typing");
  const [input, setInput] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [seenId, setSeenId] = useState<string | null>(null);
  const [profile, setProfile] = useState<SkinProfile | null>(null);
  const [handedOff, setHandedOff] = useState(false);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [askConsent, setAskConsent] = useState(false);
  const [pendingImage, setPendingImage] = useState<{ base64: string; mediaType: string } | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const addToCart = useCartStore((s) => s.addToCart);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const busy = waiting || streaming;

  const scrollDown = useCallback(() => {
    const el = scrollRef.current;
    if (el && nearBottom.current) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, []);

  // The advisor "types" its greeting when the page opens.
  useEffect(() => {
    const t = setTimeout(() => {
      setMessages([{ id: uid(), role: "assistant", content: GREETING_TEXT, time: Date.now(), typewriter: true }]);
      setGreeting("done");
    }, 1100);
    return () => clearTimeout(t);
  }, []);

  useEffect(scrollDown, [messages, waiting, status, scrollDown]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const started = messages.some((m) => m.role === "user");
  const lastMessage = messages[messages.length - 1];

  function patchAssistant(id: string, fn: (m: UiMessage) => UiMessage) {
    setMessages((prev) => prev.map((m) => (m.id === id ? fn(m) : m)));
  }

  async function request(history: UiMessage[], userId: string) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // Drop the greeting and failed replies; only the newest photo is re-sent.
    const usable = history.filter((m) => !m.failed && (m.role === "user" || m.content.trim()));
    while (usable.length && usable[0].role === "assistant") usable.shift();
    const lastImageIdx = usable.map((m) => !!m.image).lastIndexOf(true);
    const payload: ChatMessage[] = usable.map((m, i) => ({
      role: m.role,
      content: m.content,
      ...(m.image && i === lastImageIdx
        ? { imageBase64: m.image.base64, imageMediaType: m.image.mediaType as ChatMessage["imageMediaType"] }
        : {}),
    }));

    setWaiting(true);
    setStatus(null);
    let assistantId: string | null = null;

    const ensureAssistant = () => {
      if (assistantId) return assistantId;
      const id = uid();
      assistantId = id;
      setWaiting(false);
      setStreaming(true);
      setMessages((prev) => [...prev, { id, role: "assistant", content: "", time: Date.now() }]);
      return id;
    };

    const fail = (text: string) => {
      const id = ensureAssistant();
      patchAssistant(id, (m) => ({ ...m, content: m.content ? `${m.content}\n\n${text}` : text, failed: true }));
    };

    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payload, profile }),
        signal: controller.signal,
      });
      setSeenId(userId);

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        fail(data?.error ?? "Sorry, something went wrong on my side.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const handle = (ev: AdvisorEvent) => {
        switch (ev.type) {
          case "status":
            setStatus(ev.text);
            break;
          case "text": {
            const id = ensureAssistant();
            setStatus(null);
            patchAssistant(id, (m) => ({ ...m, content: m.content + ev.delta }));
            break;
          }
          case "profile":
            setProfile(ev.profile);
            break;
          case "products": {
            const id = ensureAssistant();
            patchAssistant(id, (m) => ({ ...m, products: ev.products }));
            break;
          }
          case "cart": {
            const id = ensureAssistant();
            for (const item of ev.items) addToCart(item);
            patchAssistant(id, (m) => ({
              ...m,
              notes: [...(m.notes ?? []), ...ev.items.map((i) => `Added ${i.name}${i.quantity > 1 ? ` × ${i.quantity}` : ""} to your cart`)],
            }));
            break;
          }
          case "suggestions": {
            const id = ensureAssistant();
            patchAssistant(id, (m) => ({ ...m, suggestions: ev.items }));
            break;
          }
          case "handoff": {
            const id = ensureAssistant();
            setHandedOff(true);
            patchAssistant(id, (m) => ({ ...m, notes: [...(m.notes ?? []), "Sent to the BRAMA team"] }));
            break;
          }
          case "error":
            fail(ev.message);
            break;
        }
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (line) handle(JSON.parse(line) as AdvisorEvent);
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") fail("Sorry, I lost connection.");
    } finally {
      setWaiting(false);
      setStreaming(false);
      setStatus(null);
    }
  }

  function send(text?: string) {
    const content = (text ?? input).trim();
    if ((!content && !pendingImage) || busy || greeting === "typing") return;

    const userMessage: UiMessage = {
      id: uid(),
      role: "user",
      content: content || "Here's a photo of my skin.",
      time: Date.now(),
      image: pendingImage ?? undefined,
    };
    // Quick replies are one-shot: clear them once the conversation moves on.
    const next = [...messages.map((m) => (m.suggestions ? { ...m, suggestions: undefined } : m)), userMessage];
    setMessages(next);
    setInput("");
    setPendingImage(null);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    nearBottom.current = true;
    void request(next, userMessage.id);
  }

  function retry() {
    if (busy) return;
    const trimmed = [...messages];
    while (trimmed.length && trimmed[trimmed.length - 1].failed) trimmed.pop();
    const lastUser = [...trimmed].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    setMessages(trimmed);
    void request(trimmed, lastUser.id);
  }

  function startOver() {
    abortRef.current?.abort();
    setMessages([{ id: uid(), role: "assistant", content: GREETING_TEXT, time: Date.now() }]);
    setProfile(null);
    setHandedOff(false);
    setPendingImage(null);
    setSeenId(null);
    setInput("");
  }

  function handlePhotoClick() {
    if (!photoConsent) {
      setAskConsent(true);
      return;
    }
    fileInputRef.current?.click();
  }

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setAttachmentError("Please choose a JPEG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setAttachmentError("That photo is too large. Please pick one under 5MB.");
      return;
    }
    setAttachmentError(null);
    setPendingImage({ base64: await fileToBase64(file), mediaType: file.type });
  }

  function onInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  }

  const showStarters = !started && greeting === "done" && messages.length === 1;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 md:pt-20">
      <header className="mb-8 max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-brand text-brand-600">Skin Advisor</p>
        <h1 className="mt-2 font-serif text-4xl font-medium leading-tight text-ink-900 md:text-5xl">
          A private conversation about <span className="italic text-brand-700">your skin</span>
        </h1>
        <p className="mt-3 text-ink-600">
          Tell us what you&apos;re dealing with. We&apos;ll ask a few gentle questions, then suggest only what suits you.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section
          aria-label="Skin advisor chat"
          className="flex h-[680px] flex-col overflow-hidden rounded-3xl border border-ink-200 bg-surface shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3">
            <div className="flex items-center gap-3 text-sm text-ink-700">
              <span className="relative">
                <Avatar />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-brand-500" />
              </span>
              <div className="leading-tight">
                <p className="font-medium text-ink-900">BRAMA Skin Advisor</p>
                <p className="text-xs text-ink-500">{busy ? "typing…" : "Online · an AI assistant, not a doctor"}</p>
              </div>
            </div>
            {started && (
              <button
                onClick={startOver}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-ink-600 transition hover:bg-ink-50"
              >
                <Trash2 size={14} /> Clear chat
              </button>
            )}
          </div>

          <div
            ref={scrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
            }}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 space-y-1 overflow-y-auto px-4 py-5 sm:px-5"
          >
            {greeting === "typing" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <TypingDots status={null} />
              </motion.div>
            )}

            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const isUser = m.role === "user";
              const firstOfGroup = !prev || prev.role !== m.role;
              const lastOfGroup = !next || next.role !== m.role;
              const isLast = i === messages.length - 1;

              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 14, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.35, ease }}
                  style={{ transformOrigin: isUser ? "bottom right" : "bottom left" }}
                  className={firstOfGroup && i > 0 ? "pt-3" : ""}
                >
                  <div className={isUser ? "flex justify-end" : "flex items-end gap-2"}>
                    {!isUser && (lastOfGroup ? <Avatar /> : <span className="w-8 shrink-0" />)}
                    <div className={isUser ? "flex max-w-[85%] flex-col items-end" : "max-w-[85%]"}>
                      {(m.content || m.image) && (
                        <div
                          className={
                            isUser
                              ? "rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-sm text-white"
                              : `whitespace-pre-wrap rounded-2xl rounded-bl-md px-4 py-2.5 text-sm ${
                                  m.failed ? "bg-red-50 text-red-800" : "bg-ink-100 text-ink-900"
                                }`
                          }
                        >
                          {m.image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={`data:${m.image.mediaType};base64,${m.image.base64}`}
                              alt="Your uploaded photo"
                              className="mb-2 max-h-48 rounded-lg"
                            />
                          )}
                          {m.typewriter ? <Typewriter text={m.content} onTick={scrollDown} /> : m.content}
                          {!isUser && streaming && isLast && !m.failed && (
                            <span className="ml-0.5 inline-block h-3.5 w-0.5 translate-y-0.5 animate-pulse bg-ink-500" />
                          )}
                        </div>
                      )}
                      {m.failed && (
                        <button
                          onClick={retry}
                          className="mt-1.5 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-brand-700 transition hover:bg-brand-50"
                        >
                          <RotateCcw size={12} /> Try again
                        </button>
                      )}
                      {lastOfGroup && !m.failed && (
                        <p className="mt-1 px-1 text-[11px] text-ink-400">
                          {clock(m.time)}
                          {isUser && seenId === m.id && " · Seen"}
                        </p>
                      )}
                    </div>
                  </div>

                  {m.notes && m.notes.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 pl-10">
                      {m.notes.map((n) => (
                        <span key={n} className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs text-brand-700">
                          <Check size={12} /> {n}
                        </span>
                      ))}
                    </div>
                  )}

                  {m.products && m.products.length > 0 && (
                    <div className="-mx-1 mt-3 flex gap-3 overflow-x-auto px-1 pb-2 pl-10 [scrollbar-width:thin]">
                      {m.products.map((p, idx) => (
                        <ProductCard key={p.id} p={p} index={idx} />
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}

            {waiting && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="pt-3">
                <TypingDots status={status} />
              </motion.div>
            )}
            {streaming && status && <p className="pl-10 pt-1 text-xs text-ink-500">{status}</p>}

            <AnimatePresence>
              {(showStarters || (!busy && lastMessage?.suggestions?.length)) && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.25 }}
                  className="flex flex-wrap justify-end gap-2 pt-3"
                >
                  {(showStarters ? STARTERS : lastMessage?.suggestions ?? []).map((s, i) => (
                    <motion.button
                      key={s}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 + i * 0.08 }}
                      onClick={() => send(s)}
                      className="rounded-full border border-brand-300 bg-surface px-4 py-2 text-left text-sm text-brand-800 transition hover:bg-brand-50"
                    >
                      {s}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {askConsent && !photoConsent && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden border-t border-ink-100 bg-brand-50"
              >
                <div className="flex items-start gap-3 px-5 py-4 text-sm text-ink-700">
                  <Camera size={18} className="mt-0.5 shrink-0 text-brand-600" />
                  <div className="flex-1">
                    <p className="font-medium text-ink-900">Before you add a photo</p>
                    <p className="mt-1">
                      Your photo is sent securely to our AI service to read your skin for this chat only. BRAMA doesn&apos;t
                      save it. You can skip this and just describe your skin.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => {
                          setPhotoConsent(true);
                          setAskConsent(false);
                          fileInputRef.current?.click();
                        }}
                        className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                      >
                        I understand, choose photo
                      </button>
                      <button
                        onClick={() => setAskConsent(false)}
                        className="rounded-full px-4 py-1.5 text-xs text-ink-600 transition hover:bg-surface"
                      >
                        No thanks
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="border-t border-ink-100 px-4 py-3"
          >
            {attachmentError && <p className="mb-2 px-1 text-xs text-red-600">{attachmentError}</p>}
            {pendingImage && (
              <div className="mb-2 flex items-center gap-2 px-1 text-xs text-brand-700">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:${pendingImage.mediaType};base64,${pendingImage.base64}`}
                  alt="Attached photo preview"
                  className="h-10 w-10 rounded-lg object-cover"
                />
                Photo attached
                <button type="button" onClick={() => setPendingImage(null)} aria-label="Remove photo" className="text-ink-500 hover:text-ink-800">
                  <X size={14} />
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
              <button
                type="button"
                onClick={handlePhotoClick}
                aria-label="Add an optional photo"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink-200 text-ink-600 transition hover:bg-ink-50"
              >
                <Camera size={18} />
              </button>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={onInput}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                placeholder="Describe your skin, concerns or allergies…"
                maxLength={1000}
                aria-label="Message the skin advisor"
                className="max-h-[120px] min-h-10 flex-1 resize-none rounded-2xl border border-ink-200 bg-transparent px-4 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-400"
              />
              <button
                type="submit"
                disabled={busy || greeting === "typing" || (!input.trim() && !pendingImage)}
                aria-label="Send"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-40"
              >
                <ArrowUp size={18} />
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-4">
          {handedOff && (
            <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-ink-800">
              Your request has been sent to the BRAMA team. They&apos;ll reply in your{" "}
              <Link href="/inbox" className="font-medium text-brand-700 underline">
                inbox
              </Link>
              .
            </div>
          )}

          <AnimatePresence>
            {profile && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-ink-200 bg-surface p-5"
              >
                <h2 className="text-sm font-semibold text-ink-900">What I understood</h2>
                <p className="mt-2 text-sm text-ink-700">
                  Skin type: <span className="font-medium capitalize">{profile.skinType}</span>
                </p>
                {profile.concerns.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {profile.concerns.map((c) => (
                      <motion.span
                        key={c}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-700"
                      >
                        {concernLabel(c)}
                      </motion.span>
                    ))}
                  </div>
                )}
                {profile.sensitivities.length > 0 && (
                  <p className="mt-2 text-xs text-ink-600">Avoiding: {profile.sensitivities.join(", ")}</p>
                )}
                <p className="mt-3 text-xs text-ink-500">Something off? Just tell me and I&apos;ll adjust.</p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-3">
            {TRUST_POINTS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-3 rounded-2xl border border-ink-200 bg-surface p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Icon size={18} />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink-900">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-600">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
