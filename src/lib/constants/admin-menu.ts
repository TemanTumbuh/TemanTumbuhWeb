// ============================================
// Admin Menu Items & Permissions
// ============================================

import type { SidebarMenuItemType } from "@/types/admin.types";

// Gallery & About Us disembunyikan sampai Fase 2. Halamannya masih ada di
// src/app/admin; URL-nya dialihkan ke /admin lewat `redirects` di next.config.ts.
// Untuk menampilkan lagi: tambahkan item di sini (ikon Images / Info) dan hapus redirect-nya.
export const ADMIN_MENU_ITEMS: SidebarMenuItemType[] = [
  {
    id: "dashboard",
    label: "Beranda",
    icon: "BarChart3",
    href: "/admin",
  },
  {
    id: "users",
    label: "Kelola Anggota",
    icon: "Users",
    href: "/admin/users",
  },
  {
    id: "roles",
    label: "Role & Izin",
    icon: "ShieldCheck",
    href: "/admin/roles",
  },
  {
    id: "categories",
    label: "Kategori Feed",
    icon: "Layers",
    href: "/admin/categories",
  },
  {
    id: "faqs",
    label: "Kelola FAQ",
    icon: "HelpCircle",
    href: "/admin/faqs",
  },
  {
    id: "agenda",
    label: "Kelola Agenda",
    icon: "Calendar",
    href: "/admin/agenda",
  },
];
export const ADMIN_PERMISSIONS = {
  VIEW_DASHBOARD: "view_dashboard",
  MANAGE_USERS: "manage_users",
  MANAGE_CATEGORIES: "manage_categories",
  MANAGE_FAQS: "manage_faqs",
  MANAGE_GALLERY: "manage_gallery",
  MANAGE_CONTENT: "manage_content",
  VIEW_ANALYTICS: "view_analytics",
};

