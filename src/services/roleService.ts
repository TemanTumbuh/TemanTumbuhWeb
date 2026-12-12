import { http, unwrapData } from "@/lib/http";
import type { Permission, Role } from "@/types/role.types";

/** Batas dari `roleSchema` backend. */
export const ROLE_RULES = {
  nameMin: 2,
  nameMax: 50,
  descriptionMax: 255,
  slugPattern: /^[a-z0-9][a-z0-9_-]{1,49}$/,
} as const;

/** Semua endpoint role butuh login + permission `roles:read` / `roles:manage`. */
export async function listRoles(signal?: AbortSignal): Promise<Role[]> {
  return unwrapData<Role[]>(await http.get("/api/roles", { auth: true, signal })) ?? [];
}

export async function listPermissions(signal?: AbortSignal): Promise<Permission[]> {
  return (
    unwrapData<Permission[]>(
      await http.get("/api/roles/permissions", { auth: true, signal }),
    ) ?? []
  );
}

export interface RoleInput {
  name: string;
  description?: string | null;
  permissions?: string[];
}

export async function createRole(input: RoleInput): Promise<Role> {
  return unwrapData<Role>(await http.post("/api/roles", { ...input }, { auth: true }));
}

export async function updateRole(
  id: number,
  fields: { name?: string; description?: string | null; is_default?: true },
): Promise<Role> {
  return unwrapData<Role>(await http.patch(`/api/roles/${id}`, fields, { auth: true }));
}

export async function setRolePermissions(id: number, permissions: string[]): Promise<Role> {
  return unwrapData<Role>(
    await http.put(`/api/roles/${id}/permissions`, { permissions }, { auth: true }),
  );
}

/** Ditolak untuk role sistem, role default, atau role yang masih dipakai user. */
export async function deleteRole(id: number): Promise<void> {
  await http.del(`/api/roles/${id}`, { auth: true });
}
