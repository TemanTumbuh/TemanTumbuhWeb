import type { User } from "@/types/feed.types";
import { isAdminEmail } from "@/lib/auth/adminAllowlist";
import { isAllowedImageSrc } from "@/lib/imageHosts";

/**
 * Bentuk user dari backend (`/auth/me`, login, register, `/api/users/:id`).
 * Berbeda dengan post & kategori, data user dari backend masih snake_case.
 */
export interface UserDto {
  id: string;
  username: string;
  /** Dikirim sejak BE `0085761`; server lama tidak mengirimnya. */
  full_name?: string | null;
  /**
   * Hanya dikirim untuk diri sendiri atau admin (G7). Profil orang lain dan
   * daftar user untuk non-admin tidak membawa email.
   */
  email?: string;
  bio: string | null;
  avatar_url: string | null;
  is_active: boolean;
  role_id: number | null;
  place_id: string | null;
  created_at: string;
  last_login: string | null;
  /**
   * Dikirim `/auth/me`, login, dan register sejak BE `d032719` (N2).
   * Opsional: server lama dan endpoint lain (mis. `PATCH /api/users/:id`) tidak mengirimnya.
   */
  role?: string | null;
  isSuperadmin?: boolean;
  permissions?: string[];
}

/**
 * Admin bila backend menyebut role `admin` / superadmin (N2). Bila backend tidak
 * mengirim role sama sekali (server lama), jatuh ke allowlist email.
 */
function resolveRole(dto: UserDto): User["role"] {
  if (dto.role !== undefined || dto.isSuperadmin !== undefined) {
    return dto.isSuperadmin || dto.role === "admin" ? "admin" : "user";
  }
  return isAdminEmail(dto.email) ? "admin" : "user";
}

/** Ubah user backend ke bentuk `User` yang dipakai komponen FE. */
export function normalizeUser(dto: UserDto): User {
  return {
    id: dto.id,
    // Nama lengkap opsional; bila kosong, username jadi nama tampilan.
    name: dto.full_name?.trim() || dto.username,
    fullName: dto.full_name,
    username: dto.username,
    email: dto.email ?? "",
    // UserAvatar jatuh ke inisial bila kosong atau host-nya tidak diizinkan.
    avatar: isAllowedImageSrc(dto.avatar_url) ? dto.avatar_url : "",
    bio: dto.bio ?? undefined,
    role: resolveRole(dto),
    roleId: dto.role_id,
    // undefined = backend tidak mengirim permission (server lama); lihat postPermissions.
    permissions: dto.permissions,
    isSuperadmin: dto.isSuperadmin,
    createdAt: dto.created_at,
  };
}
