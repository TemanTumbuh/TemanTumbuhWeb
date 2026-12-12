import { http, unwrapData, unwrapOffsetList, type OffsetMeta } from "@/lib/http";
import type { UserDto } from "@/lib/normalize/user";

export interface ListUsersParams {
  /** 1-based (backend 0-based; dikonversi di sini). */
  page: number;
  limit: number;
  search?: string;
  order?: "asc" | "desc";
  orderBy?: "created_at" | "username" | "last_login";
  signal?: AbortSignal;
}

export interface UserPage {
  users: UserDto[];
  /** `page` sudah 1-based. */
  meta: OffsetMeta;
}

/**
 * `GET /api/users`. Backend hanya bisa mencari di SATU kolom; kata kunci yang
 * berisi "@" dicari di email, selain itu di username.
 */
export async function listUsers({
  page,
  limit,
  search,
  order = "desc",
  orderBy = "created_at",
  signal,
}: ListUsersParams): Promise<UserPage> {
  const q = search?.trim() ?? "";
  const body = await http.get("/api/users", {
    auth: true,
    query: {
      page: page - 1,
      limit,
      order,
      orderBy,
      search: q || undefined,
      searchBy: q.includes("@") ? "email" : "username",
    },
    signal,
  });
  const { items, meta } = unwrapOffsetList<UserDto>(body);
  return {
    users: items,
    meta: {
      page: (meta.page ?? 0) + 1,
      limit: meta.limit ?? limit,
      total: meta.total ?? items.length,
      totalPages: Math.max(1, meta.totalPages ?? 1),
    },
  };
}

/** `GET /api/users/:id` — publik. */
export async function getUser(id: string, signal?: AbortSignal): Promise<UserDto> {
  return unwrapData<UserDto>(await http.get(`/api/users/${id}`, { signal }));
}

/** `PUT /api/users/:id/role` — permission `users:assign_role`. */
export async function assignUserRole(id: string, roleId: number): Promise<UserDto> {
  return unwrapData<UserDto>(
    await http.put(`/api/users/${id}/role`, { role_id: roleId }, { auth: true }),
  );
}

/**
 * Aktif/nonaktifkan akun lewat `PATCH /api/users/:id`. Backend DIAM-DIAM
 * mengabaikan `is_active` bila admin tidak punya `users:manage_status`, jadi
 * cek nilai balikannya.
 */
export async function setUserActive(id: string, isActive: boolean): Promise<UserDto> {
  return unwrapData<UserDto>(
    await http.patch(`/api/users/${id}`, { is_active: isActive }, { auth: true }),
  );
}

/** `DELETE /api/users/:id` — pemilik akun atau admin. Permanen. */
export async function deleteUser(id: string): Promise<void> {
  await http.del(`/api/users/${id}`, { auth: true });
}
