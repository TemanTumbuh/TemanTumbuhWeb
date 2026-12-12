/** Bentuk role dari `/api/roles`. */
export interface Role {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  /** Role bawaan sistem: tidak bisa dihapus. */
  is_system: boolean;
  /** Role untuk user baru. */
  is_default: boolean;
  /** Otomatis punya semua izin; daftar `permissions` kosong. */
  is_superadmin: boolean;
  /** Key permission, mis. "posts:delete:any". */
  permissions: string[];
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: number;
  key: string;
  /** Kelompok, mis. "posts", "categories". */
  resource: string;
  description: string | null;
}
