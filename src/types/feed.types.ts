// User interface
export interface User {
  id: string;
  /** Nama tampilan: nama lengkap, atau username bila kosong. */
  name: string;
  /** Nama lengkap mentah. `null` = belum diisi, `undefined` = server belum mendukung. */
  fullName?: string | null;
  email: string;
  avatar: string;
  bio?: string;
  username?: string;

  role: "user" | "admin";
  /** Id role dari backend. */
  roleId?: number | null;
  /**
   * Permission dari backend (`/auth/me`, login). `undefined` bila backend tidak
   * mengirimnya (server lama) — pemeriksaan izin lalu jatuh ke `role`.
   */
  permissions?: string[];
  isSuperadmin?: boolean;
  /** ISO 8601 — kapan akun dibuat. */
  createdAt?: string;
}

/**
 * Post DUMMY — hanya dipakai riwayat postingan di halaman profil sampai
 * integrasi profil (PR5) memakai `GET /api/v1/posts?userId=` (gap N7).
 * Feed sudah memakai `Post` dari `@/types/post.types` (bentuk backend).
 */
export interface MockPost {
  id: string;
  userId: string;
  user: User;
  content: string;
  image?: string;
  category: string;
  timestamp: Date;
  likes: number;
  comments: number;
  shares: number;
  isLiked?: boolean;
}

// Auth context type
export interface AuthContextType {
  currentUser: User | null;
  isLoggedIn: boolean;

  /**
   * `false` selama sesi masih dipulihkan (SSR, lalu refresh token → `/auth/me`
   * di client). Selama itu `currentUser` null walaupun sebenarnya ada sesi —
   * tunggu `true` sebelum me-redirect berdasarkan status login.
   */
  isReady: boolean;

  /** Lempar `ApiError` bila gagal (mis. email/kata sandi salah). */
  login: (email: string, password: string) => Promise<User>;

  /** Daftar lalu langsung login. Lempar `ApiError` bila gagal. */
  register: (input: {
    username: string;
    fullName?: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<User>;

  /** Cabut refresh token di server (best-effort) lalu hapus sesi lokal. */
  logout: () => Promise<void>;

  /** User sengaja logout di tab ini (bukan sesi berakhir). Kembali `false` saat login. */
  hasLoggedOut: boolean;

  /**
   * Perbarui sebagian data user di memori (dipakai Edit Profil). Belum
   * tersimpan ke server — integrasi profil (PR5) yang memanggil
   * `PATCH /api/users/:id`.
   */
  updateUser: (patch: Partial<User>) => void;
}
