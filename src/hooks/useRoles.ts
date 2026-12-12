"use client";

import { useQuery } from "@tanstack/react-query";
import { listPermissions, listRoles } from "@/services/roleService";

export const rolesKey = ["roles"] as const;

/** Daftar role (butuh `roles:read`). Gagal → kosong; UI menampilkan id role. */
export function useRoles() {
  return useQuery({
    queryKey: rolesKey,
    queryFn: ({ signal }) => listRoles(signal),
    staleTime: 5 * 60_000,
  });
}

export function usePermissions() {
  return useQuery({
    queryKey: [...rolesKey, "permissions"],
    queryFn: ({ signal }) => listPermissions(signal),
    staleTime: 30 * 60_000,
  });
}
