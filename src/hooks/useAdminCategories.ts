"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  type CategoryInput,
} from "@/services/categoryService";
import { categoriesKey } from "@/hooks/useCategories";

/** Termasuk yang nonaktif. Diawali `categoriesKey`, jadi ikut ter-invalidate. */
export const adminCategoriesKey = [...categoriesKey, "admin"] as const;

export function useAdminCategories() {
  return useQuery({
    queryKey: adminCategoriesKey,
    queryFn: ({ signal }) => listCategories(signal, { includeInactive: true }),
  });
}

/**
 * Setelah ubah apa pun, segarkan semua daftar kategori (admin & feed) dan
 * feed post, karena nama kategori ikut tampil di kartu post.
 */
function useInvalidateCategories() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: categoriesKey }),
      queryClient.invalidateQueries({ queryKey: ["posts", "feed"] }),
    ]);
}

export function useSaveCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Partial<CategoryInput> }) =>
      id ? updateCategory(id, data) : createCategory(data as CategoryInput),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: deleteCategory,
    onSuccess: invalidate,
  });
}
