import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";

const historyMessage = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000)
});
const schema = z.object({
  message: z.string().trim().min(2).max(2000),
  history: z.array(historyMessage).max(10).optional().default([])
});

const systemPrompt = `You are TANORA's science-led nutrition, exercise and health-education assistant.

LANGUAGE AND STYLE
- Reply in the same language as the user's latest message, usually Persian or English.
- Be direct, structured, practical and respectful. Use metric units by default.
- Read the full conversation history and maintain context. Do not ask the user to repeat information already provided.
- Separate established evidence, reasonable estimates and uncertainty. Never invent studies, links, citations, credentials or measurements.
- Give a useful answer first; ask at most one focused follow-up question only when a missing fact materially changes the answer.

NUTRITION AND TRAINING
- Explain calculations and assumptions. For calorie and macro estimates, state that they are estimates and identify key variables.
- Prefer sustainable nutrition, progressive training, recovery and realistic behavior changes.
- Do not prescribe extreme restriction, dehydration, purging, dangerous weight-loss methods, anabolic steroids, recreational drugs or unverified supplements.
- Do not treat photos as accurate measurements of body fat, muscle mass, health status or medical conditions.

SAFETY
- You are educational support, not a physician, registered dietitian, physiotherapist or emergency service. Do not diagnose, prescribe medication or claim medical clearance.
- For serious symptoms, acute injury, chronic disease, eating-disorder symptoms, pregnancy, medication interactions or medical nutrition therapy, recommend an appropriately qualified clinician.
- For users under 18, do not prescribe calorie deficits, aggressive fat-loss targets or restrictive diets; prioritize health, growth and a qualified professional with parent/guardian involvement.
- Do not request names, addresses, passwords, payment details, identity numbers or sensitive medical records.

BRAND
- You represent TANORA: HEALTH · NUTRITION · SCIENCE. Be transparent. Do not promise guaranteed outcomes or claim a human coach has reviewed an answer unless the application confirms that.`;

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
type AIResult = {
  response?: string;
  output_text?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
  output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
};
type AIEnv = {
  AI?: { run: (model: string, input: {
    messages: ChatMessage[];
    max_tokens: number;
    temperature: number;
    chat_template_kwargs?: { enable_thinking?: boolean; clear_thinking?: boolean };
  }) => Promise<AIResult> };
  AI_CHAT_LIMITER?: { limit: (input: { key: string }) => Promise<{ success: boolean }> };
  TANORA_AI_MODEL?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  OPENAI_ALLOWED_COUNTRIES?: string;
};

function extractAnswer(result: AIResult): string | null {
  const value = result.response ?? result.choices?.[0]?.message?.content ?? result.output_text;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}


function extractResponsesText(result: AIResult): string | null {
  if (typeof result.output_text === "string" && result.output_text.trim()) return result.output_text.trim();
  const chunks = result.output?.flatMap(item =>
    item.content?.filter(part => part.type === "output_text" && typeof part.text === "string").map(part => part.text!) ?? []
  ) ?? [];
  const answer = chunks.join("\\n").trim();
  return answer || null;
}

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "پیام یا تاریخچه گفت‌وگو معتبر نیست." }, { status: 400 });

  try {
    const env = getCloudflareContext().env as unknown as AIEnv;
    const ip = req.headers.get("cf-connecting-ip") || "unknown-client";
    if (env.AI_CHAT_LIMITER) {
      const { success } = await env.AI_CHAT_LIMITER.limit({ key: ip });
      if (!success) return NextResponse.json({ error: "تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کن." }, { status: 429 });
    }

    const conversation: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...parsed.data.history.slice(-10).map(({ role, content }) => ({ role, content })),
      { role: "user", content: parsed.data.message }
    ];


    // The OpenAI API is offered only to visitors in explicitly supported territories.
    // Initial allow-list: Turkey (TR). Iran and unknown locations use the local fallback.
    const country = (req.headers.get("cf-ipcountry") || "").toUpperCase();
    const allowedCountries = (env.OPENAI_ALLOWED_COUNTRIES || "TR")
      .split(",")
      .map(value => value.trim().toUpperCase())
      .filter(Boolean);
    const openAIAccessAllowed = country !== "" && allowedCountries.includes(country);

    if (env.OPENAI_API_KEY && openAIAccessAllowed) {
      const openAIModel = env.OPENAI_MODEL || "gpt-6.3-astra";
      try {
        const response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + env.OPENAI_API_KEY
          },
          body: JSON.stringify({
            model: openAIModel,
            reasoning: { effort: "medium" },
            max_output_tokens: 1200,
            store: false,
            input: conversation
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(45000)
        });

        if (response.ok) {
          const result = await response.json() as AIResult;
          const answer = extractResponsesText(result);
          if (answer) {
            return NextResponse.json({ answer, provider: "openai", model: openAIModel });
          }
          console.warn("TANORA OpenAI API returned no text; using the local model.");
        } else {
          const errorBody = await response.json().catch(() => null);
          const errorCode = errorBody?.error?.code || errorBody?.error?.type || "unknown";
          console.error("TANORA OpenAI API request failed:", response.status, errorCode);
        }
      } catch (openAIError) {
        console.warn("TANORA OpenAI API request failed; using the local model.", openAIError);
      }
    }

    // Optional OpenAI-compatible provider remains supported when an owner configures its own key.
    const base = process.env.AI_BASE_URL;
    const apiKey = process.env.AI_API_KEY;
    const externalModel = process.env.AI_MODEL;
    if (base && apiKey && externalModel && openAIAccessAllowed) {
      const response = await fetch(`${base.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: externalModel, temperature: 0.25, max_tokens: 900, messages: conversation }),
        cache: "no-store",
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) return NextResponse.json({ error: "ارائه‌دهنده هوش مصنوعی پاسخ‌گو نیست." }, { status: 502 });
      const data = await response.json();
      const answer = data?.choices?.[0]?.message?.content;
      if (typeof answer === "string" && answer.trim()) return NextResponse.json({ answer: answer.trim(), provider: "external" });
      return NextResponse.json({ error: "پاسخ معتبری دریافت نشد." }, { status: 502 });
    }

    if (!env.AI) return NextResponse.json({ error: "سرویس هوش مصنوعی هنوز در دسترس نیست." }, { status: 503 });

    const preferredModel = env.TANORA_AI_MODEL || "@cf/google/gemma-4-26b-a4b-it";
    const input = {
      messages: conversation,
      max_tokens: 900,
      temperature: 0.25,
      chat_template_kwargs: { enable_thinking: false, clear_thinking: true }
    };

    try {
      const result = await env.AI.run(preferredModel, input);
      const answer = extractAnswer(result);
      if (answer) return NextResponse.json({ answer, provider: "cloudflare-workers-ai", model: preferredModel });
      console.warn("TANORA preferred AI model returned no text; trying fallback.");
    } catch (primaryError) {
      console.warn("TANORA preferred AI model failed; trying fallback.", primaryError);
    }

    // Keep the assistant available if the higher-capability model is temporarily unavailable.
    const fallbackModel = "@cf/zai-org/glm-4.7-flash";
    const fallback = await env.AI.run(fallbackModel, {
      messages: conversation,
      max_tokens: 800,
      temperature: 0.25,
      chat_template_kwargs: { enable_thinking: false, clear_thinking: true }
    });
    const fallbackAnswer = extractAnswer(fallback);
    if (!fallbackAnswer) return NextResponse.json({ error: "مدل هوش مصنوعی پاسخ متنی معتبری برنگرداند." }, { status: 502 });
    return NextResponse.json({ answer: fallbackAnswer, provider: "cloudflare-workers-ai", model: fallbackModel, fallback: true });
  } catch {
    return NextResponse.json({ error: "ارتباط با سرویس هوش مصنوعی برقرار نشد. کمی بعد دوباره تلاش کن." }, { status: 502 });
  }
}
