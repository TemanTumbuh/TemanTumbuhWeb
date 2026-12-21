import { http, unwrapData } from "@/lib/http";
import type { Faq, FaqInput, FaqList } from "@/types/faq.types";

/** Batas dari `faqSchema` backend. */
export const FAQ_RULES = {
  questionMin: 3,
  questionMax: 300,
  answerMin: 3,
  answerMax: 5000,
} as const;

/**
 * `GET /api/v1/faqs`. Publik sejak BE `d032719` (N9); token tetap dikirim bila
 * ada karena server lama membatasinya untuk admin.
 */
export async function listFaqs(signal?: AbortSignal): Promise<FaqList> {
  const body = (await http.get("/api/v1/faqs", { auth: true, signal })) as {
    data?: Faq[] | { items?: Faq[]; total?: number; lastUpdated?: string | null };
    meta?: { total?: number; lastUpdated?: string | null };
  };
  // Controller membalas { data: Faq[], meta: { total, lastUpdated } }.
  // Bentuk { data: { items, total, lastUpdated } } (keluaran service) juga
  // diterima supaya tidak rusak bila controller berubah.
  const data = body?.data;
  const items = Array.isArray(data) ? data : (data?.items ?? []);
  const meta = Array.isArray(data) ? body?.meta : data;
  return {
    items,
    total: meta?.total ?? items.length,
    lastUpdated: meta?.lastUpdated ?? null,
  };
}

export async function createFaq(input: FaqInput): Promise<Faq> {
  return unwrapData<Faq>(await http.post("/api/v1/faqs", input, { auth: true }));
}

export async function updateFaq(id: string, fields: Partial<FaqInput>): Promise<Faq> {
  return unwrapData<Faq>(await http.patch(`/api/v1/faqs/${id}`, fields, { auth: true }));
}

export async function deleteFaq(id: string): Promise<void> {
  await http.del(`/api/v1/faqs/${id}`, { auth: true });
}
