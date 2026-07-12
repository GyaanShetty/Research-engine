"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, Bookmark, Bot, RotateCcw, Square } from "lucide-react";
import { SUGGESTED_PROMPTS } from "@/data/seed";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/stores/preferences";
import { cn } from "@/lib/utils";
import { Markdown } from "./markdown";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * BloombergGPT-style research chat. Streams token-by-token from
 * /api/ai/chat; every answer is grounded in terminal data server-side.
 */
export function ChatPanel() {
  const params = useSearchParams();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const bootQuery = useRef(false);
  const savedPrompts = usePreferences((s) => s.savedPrompts);
  const addSavedPrompt = usePreferences((s) => s.addSavedPrompt);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Support /ai?q=… deep links from the command palette.
  useEffect(() => {
    const q = params.get("q");
    if (q && !bootQuery.current) {
      bootQuery.current = true;
      void send(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || streaming) return;
    setInput("");
    const history: ChatMessage[] = [...messages, { role: "user", content: question }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        throw new Error(res.status === 429 ? "Rate limited — wait a moment." : `Request failed (${res.status}).`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        const snapshot = acc;
        setMessages([...history, { role: "assistant", content: snapshot }]);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setMessages([
          ...history,
          { role: "assistant", content: `⚠️ ${(err as Error).message || "Something went wrong."}` },
        ]);
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  const stop = () => abortRef.current?.abort();
  const reset = () => {
    stop();
    setMessages([]);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Transcript */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1 pb-4">
        {messages.length === 0 ? (
          <EmptyState onPick={send} savedPrompts={savedPrompts} />
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={cn("flex gap-3", m.role === "user" && "justify-end")}
              >
                {m.role === "assistant" && (
                  <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent-soft">
                    <Bot className="h-4 w-4 text-accent" />
                  </span>
                )}
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                    m.role === "user" ? "bg-accent text-white" : "glass",
                  )}
                >
                  {m.role === "assistant" ? (
                    m.content ? (
                      <Markdown content={m.content} />
                    ) : (
                      <ThinkingDots />
                    )
                  ) : (
                    <div className="flex items-start gap-2">
                      <span>{m.content}</span>
                      <button
                        title="Save prompt"
                        onClick={() => addSavedPrompt(m.content)}
                        className="mt-0.5 shrink-0 cursor-pointer opacity-50 transition-opacity hover:opacity-100"
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <div className="glass rounded-2xl p-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
            rows={1}
            placeholder="Ask anything — every answer references terminal data…"
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-ink-3"
          />
          {messages.length > 0 && (
            <Button type="button" variant="ghost" size="icon" onClick={reset} title="New conversation">
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
          {streaming ? (
            <Button type="button" variant="secondary" size="icon" onClick={stop} title="Stop">
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" variant="primary" size="icon" disabled={!input.trim()} title="Send">
              <ArrowUp className="h-4 w-4" />
            </Button>
          )}
        </form>
      </div>
    </div>
  );
}

function EmptyState({
  onPick,
  savedPrompts,
}: {
  onPick: (q: string) => void;
  savedPrompts: string[];
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft"
      >
        <Bot className="h-7 w-7 text-accent" />
      </motion.div>
      <div>
        <h2 className="text-lg font-semibold">Sentinel Research AI</h2>
        <p className="mt-1 max-w-md text-sm text-ink-2">
          Ask about protocols, rates, risk, governance or narratives. Answers cite the same data
          rendered across the terminal.
        </p>
      </div>
      <div className="grid w-full max-w-lg gap-2 sm:grid-cols-2">
        {[...savedPrompts.slice(0, 2), ...SUGGESTED_PROMPTS].slice(0, 8).map((p, i) => (
          <motion.button
            key={p}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 + i * 0.04 }}
            onClick={() => onPick(p)}
            className="glass glass-hover ring-focus cursor-pointer rounded-xl px-3.5 py-2.5 text-left text-[13px] text-ink-2 hover:text-ink"
          >
            {p}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function ThinkingDots() {
  return (
    <span className="flex items-center gap-1 py-1" aria-label="Thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-ink-3"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18 }}
        />
      ))}
    </span>
  );
}
