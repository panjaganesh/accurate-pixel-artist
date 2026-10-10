import { createOpenAI } from "@ai-sdk/openai";

const RUN_ID_HEADER = "X-Lovable-AIG-Run-ID";
export const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
export const DEFAULT_MODEL = "openai/gpt-6-astra";

export class AiGatewayError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Per-request Responses provider. Reuses a gateway-issued run id across calls within one request. */
export function createGatewayProvider() {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new AiGatewayError(401, "AI is not configured for this project.");
  let runId: string | undefined;
  const fetchWithRunId = async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (runId && !headers.has(RUN_ID_HEADER)) headers.set(RUN_ID_HEADER, runId);
    const res = await fetch(input, { ...init, headers });
    runId ??= res.headers.get(RUN_ID_HEADER)?.trim() || undefined;
    return res;
  };
  return createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: fetchWithRunId,
  });
}

export const responsesOptions = {
  openai: {
    forceReasoning: true,
    reasoningEffort: "low",
    reasoningSummary: "auto",
    store: false,
    include: ["reasoning.encrypted_content"],
  },
} as const;

/** Map a gateway/SDK error to a user-safe status + message. */
export function toSafeAiError(e: unknown): AiGatewayError {
  if (e instanceof AiGatewayError) return e;
  const status = (e as { statusCode?: number; status?: number })?.statusCode ?? (e as { status?: number })?.status ?? 500;
  const msg =
    status === 402 ? "AI credits have run out for this workspace. Add credits in Settings → Plans & credits to continue."
    : status === 429 ? "The AI service is busy right now. Please try again in a minute."
    : status === 403 ? "AI access is currently unavailable for this workspace."
    : status === 401 ? "AI is not configured for this project."
    : "AI suggestions couldn't be generated right now. Please try again later.";
  return new AiGatewayError(status, msg);
}
