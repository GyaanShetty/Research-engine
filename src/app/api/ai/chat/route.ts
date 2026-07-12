import { NextRequest } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { ANALYST_SYSTEM_PROMPT, buildResearchContext } from "@/server/ai/context";
import { offlineAnswer } from "@/server/ai/offline-analyst";

export const runtime = "nodejs";
export const maxDuration = 120;

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(8000),
      }),
    )
    .min(1)
    .max(40),
});

function textStream(chunks: AsyncIterable<string> | string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of chunks as AsyncIterable<string>) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (err) {
        controller.enqueue(
          encoder.encode("\n\n_Provider stream interrupted — partial answer above._"),
        );
        console.error("[ai/chat] stream error", err);
      } finally {
        controller.close();
      }
    },
  });
}

/** Word-by-word async iterator for offline answers (typewriter feel). */
async function* typewriter(text: string): AsyncIterable<string> {
  const words = text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 4) {
    yield words.slice(i, i + 4).join("");
    await new Promise((r) => setTimeout(r, 12));
  }
}

async function* anthropicStream(
  messages: { role: "user" | "assistant"; content: string }[],
  context: string,
): AsyncIterable<string> {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  const stream = client.messages.stream({
    model: "claude-opus-4-8",
    max_tokens: 4096,
    thinking: { type: "adaptive" },
    system: [
      { type: "text", text: ANALYST_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
      { type: "text", text: context },
    ],
    messages,
  });
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }
}

async function* openaiStream(
  messages: { role: "user" | "assistant"; content: string }[],
  context: string,
): AsyncIterable<string> {
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI();
  const stream = await client.chat.completions.create({
    model: "gpt-4o",
    stream: true,
    messages: [
      { role: "system", content: `${ANALYST_SYSTEM_PROMPT}\n\n${context}` },
      ...messages,
    ],
  });
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "anon";
  const rl = rateLimit(`ai:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.ok) {
    return new Response("Rate limit exceeded. Try again shortly.", {
      status: 429,
      headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) },
    });
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return new Response("Invalid request body.", { status: 400 });
  }
  const { messages } = parsed.data;

  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Accel-Buffering": "no",
  };

  // Provider selection: Anthropic → OpenAI → offline analyst.
  try {
    if (process.env.ANTHROPIC_API_KEY) {
      const context = await buildResearchContext();
      return new Response(textStream(anthropicStream(messages, context)), { headers });
    }
    if (process.env.OPENAI_API_KEY) {
      const context = await buildResearchContext();
      return new Response(textStream(openaiStream(messages, context)), { headers });
    }
  } catch (err) {
    console.error("[ai/chat] provider init failed, using offline analyst", err);
  }

  const answer = offlineAnswer(messages[messages.length - 1].content);
  return new Response(textStream(typewriter(answer)), { headers });
}
