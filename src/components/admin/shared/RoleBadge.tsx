import type { Role } from "@/types/role.types";

/** Warna mengikuti tingkat akses: makin tinggi makin menonjol. */
function toneOf(role: Role | undefined): string {
  if (role?.is_superadmin) return "bg-purple-100 text-purple-700";
  if (role?.slug === "admin") return "bg-brand-100 text-brand-700";
  // Role default (anggota biasa) atau role yang datanya belum termuat.
  if (!role || role.is_default || role.slug === "user") return "bg-gray-100 text-gray-600";
  return "bg-blue-100 text-info";
}

interface RoleBadgeProps {
  role: Role | undefined;
  /** Teks saat `role` tidak ditemukan. */
  fallback: string;
}

export default function RoleBadge({ role, fallback }: RoleBadgeProps) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold uppercase ${toneOf(role)}`}
    >
      {role?.name ?? fallback}
    </span>
  );
}
