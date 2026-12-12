import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimitBinding = {
  limit: (input: { key: string }) => Promise<{ success: boolean }>;
};

type RateLimitName =
  | "ORDER_CREATE_LIMITER"
  | "ORDER_LOOKUP_LIMITER"
  | "PAYMENT_REPORT_LIMITER";

type RateLimitEnv = Record<RateLimitName, RateLimitBinding | undefined>;

export async function checkIpRateLimit(
  request: Request,
  bindingName: RateLimitName,
  keyPrefix = "default"
): Promise<"allowed" | "limited" | "unavailable"> {
  try {
    const env = getCloudflareContext().env as unknown as RateLimitEnv;
    const limiter = env[bindingName];
    if (!limiter) return process.env.NODE_ENV === "production" ? "unavailable" : "allowed";
    const ip = request.headers.get("cf-connecting-ip") || "unknown-client";
    const key = keyPrefix + ":" + ip;
    const result = await limiter.limit({ key });
    return result.success ? "allowed" : "limited";
  } catch {
    return process.env.NODE_ENV === "production" ? "unavailable" : "allowed";
  }
}

export function normalizePhone(value: string): string {
  const ascii = value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 && code <= 0x06f9 ? code - 0x06f0 : code - 0x0660);
  });
  return ascii.replace(/[^+\d]/g, "");
}
