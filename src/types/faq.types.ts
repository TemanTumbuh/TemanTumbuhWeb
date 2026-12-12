/** Bentuk FAQ dari `/api/v1/faqs`. */
export interface Faq {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
  updatedAt: string;
}

export interface FaqList {
  items: Faq[];
  total: number;
  /** ISO timestamp perubahan terakhir; `null` bila belum ada FAQ. */
  lastUpdated: string | null;
}

export type FaqInput = Pick<Faq, "question" | "answer">;
