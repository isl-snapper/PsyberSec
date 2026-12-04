import { apiRequest } from "@/lib/api-client";

export type ProviderId = "gemini" | "openrouter" | "virustotal";

export const PROVIDERS: { id: ProviderId; label: string; kind: "llm" | "scanner" }[] = [
  { id: "gemini", label: "Gemini", kind: "llm" },
  { id: "openrouter", label: "OpenRouter", kind: "llm" },
  { id: "virustotal", label: "VirusTotal", kind: "scanner" },
];

export interface ProviderStatus {
  provider: ProviderId;
  hasKey: boolean;
}

async function safeErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.clone().json();
    if (typeof data?.message === "string") return data.message;
    if (typeof data?.error === "string") return data.error;
  } catch {
    /* not JSON */
  }
  return fallback;
}

export async function getProviderStatus(provider: ProviderId): Promise<ProviderStatus> {
  const res = await apiRequest(`/providers/${provider}/status`);
  if (!res.ok) throw new Error(await safeErrorMessage(res, `Could not load status for ${provider}.`));
  const data = await res.json().catch(() => ({}));
  return { provider, hasKey: Boolean(data?.hasKey) };
}

export async function saveProviderKey(provider: ProviderId, apiKey: string): Promise<void> {
  const res = await apiRequest(`/providers/${provider}/key`, {
    method: "POST",
    body: JSON.stringify({ apiKey }),
  });
  if (!res.ok) throw new Error(await safeErrorMessage(res, `Could not save the ${provider} key.`));
}

export async function deleteProviderKey(provider: ProviderId): Promise<void> {
  const res = await apiRequest(`/providers/${provider}/key`, { method: "DELETE" });
  if (!res.ok) throw new Error(await safeErrorMessage(res, `Could not delete the ${provider} key.`));
}

export interface CheckoutResult {
  checkoutUrl: string;
}

export async function startCheckout(successUrl: string, cancelUrl: string): Promise<CheckoutResult> {
  const res = await apiRequest("/billing/checkout", {
    method: "POST",
    body: JSON.stringify({ successUrl, cancelUrl }),
  });
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Could not start checkout."));
  const data = await res.json().catch(() => ({}));
  if (typeof data?.checkoutUrl !== "string" || !data.checkoutUrl) {
    throw new Error("Checkout session did not return a redirect URL.");
  }
  return { checkoutUrl: data.checkoutUrl };
}
