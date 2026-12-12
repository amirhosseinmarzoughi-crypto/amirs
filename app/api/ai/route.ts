import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";

const schema = z.object({ message: z.string().trim().min(2).max(2000) });
const systemPrompt = `You are TANORA's educational nutrition and fitness assistant. Answer in the user's language (Persian or English). Be evidence-aware, cautious and clear. Explain uncertainty and distinguish established evidence from preliminary findings. Do not diagnose, prescribe treatment, create unsafe crash diets, advise steroid or drug use, or give medical clearance. For injuries, disease, eating-disorder symptoms, minors' individualized diets, pregnancy, or medical conditions, recommend evaluation by an appropriately qualified clinician. For body-fat or muscle estimates from photos, state that photos cannot accurately measure body composition. Do not ask for identifying or sensitive personal information. You are educational support, not a doctor or licensed dietitian.`;

type AIEnv = {
  AI?: {
    run: (model: string, input: {
      messages: Array<{ role: "system" | "user"; content: string }>;
      max_tokens: number;
      temperature: number;
      reasoning_effort?: "low" | "medium" | "high" | null;
      chat_template_kwargs?: { enable_thinking?: boolean; clear_thinking?: boolean };
    }) => Promise<{ response?: string; choices?: Array<{ message?: { content?: string | null } }> }>;
  };
  AI_CHAT_LIMITER?: { limit: (input: { key: string }) => Promise<{ success: boolean }> };
};

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "پیام معتبر نیست." }, { status: 400 });

  try {
    const env = getCloudflareContext().env as unknown as AIEnv;
    const ip = req.headers.get("cf-connecting-ip") || "unknown-client";
    if (env.AI_CHAT_LIMITER) {
      const { success } = await env.AI_CHAT_LIMITER.limit({ key: ip });
      if (!success) return NextResponse.json({ error: "تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کن." }, { status: 429 });
    }

    const base = process.env.AI_BASE_URL;
    const apiKey = process.env.AI_API_KEY;
    const model = process.env.AI_MODEL;
    if (base && apiKey && model) {
      const response = await fetch(`${base.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, temperature: 0.3, max_tokens: 700, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: parsed.data.message }] }),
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
    const result = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: parsed.data.message }],
      max_tokens: 1000,
      temperature: 0.3,
      reasoning_effort: null,
      chat_template_kwargs: { enable_thinking: false, clear_thinking: true }
    }) as unknown as { response?: string; choices?: Array<{ message?: { content?: string | null } }> };
    const raw = result as unknown as Record<string, unknown>;
    const choices = raw.choices as Array<{ message?: { content?: unknown } }> | undefined;
    const answerValue = raw.response ?? choices?.[0]?.message?.content ?? raw.output_text;
    const answer = typeof answerValue === "string" ? answerValue : null;
    if (!answer?.trim()) {
      console.error("TANORA Workers AI returned no text; response keys:", Object.keys(raw));
      return NextResponse.json({ error: "مدل پاسخ متنی برنگرداند." }, { status: 502 });
    }
    return NextResponse.json({ answer: answer.trim(), provider: "cloudflare-workers-ai" });
  } catch {
    return NextResponse.json({ error: "ارتباط با سرویس هوش مصنوعی برقرار نشد." }, { status: 502 });
  }
}
