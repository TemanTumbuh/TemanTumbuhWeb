import { http, unwrapData } from "@/lib/http";
import type { Category } from "@/types/post.types";

/** Batas dari `categorySchema` backend. */
export const CATEGORY_RULES = {
  nameMin: 2,
  nameMax: 100,
  slugMin: 2,
  slugMax: 100,
  slugPattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
} as const;

/**
 * `GET /api/v1/categories` — publik. Tanpa token, backend hanya mengirim
 * kategori yang aktif. `includeInactive` hanya dihormati untuk user dengan
 * permission kelola kategori.
 */
export async function listCategories(
  signal?: AbortSignal,
  { includeInactive = false }: { includeInactive?: boolean } = {},
): Promise<Category[]> {
  const body = await http.get("/api/v1/categories", {
    query: includeInactive ? { includeInactive: "true" } : undefined,
    // Token perlu agar backend mau mengirim kategori nonaktif.
    auth: includeInactive,
    signal,
  });
  return unwrapData<Category[]>(body) ?? [];
}

export type CategoryInput = {
  name: string;
  /** Kosong = dibuat otomatis oleh backend dari nama. */
  slug?: string;
  is_active?: boolean;
};

export async function createCategory(input: CategoryInput): Promise<Category> {
  return unwrapData<Category>(
    await http.post("/api/v1/categories", input, { auth: true }),
  );
}

export async function updateCategory(
  id: string,
  fields: Partial<CategoryInput>,
): Promise<Category> {
  return unwrapData<Category>(
    await http.patch(`/api/v1/categories/${id}`, fields, { auth: true }),
  );
}

/** Post di kategori ini tidak ikut terhapus; kategorinya jadi kosong. */
export async function deleteCategory(id: string): Promise<void> {
  await http.del(`/api/v1/categories/${id}`, { auth: true });
}
