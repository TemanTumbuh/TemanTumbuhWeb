import { ApiError } from "./ApiError";

/**
 * Ubah error apa pun jadi kalimat yang aman ditampilkan ke pengguna.
 *
 * Pesan dari server hanya dipakai untuk error 4xx (validasi/bisnis, ditulis
 * untuk pengguna). Error 5xx dan error jaringan sering berisi detail teknis
 * (mis. "Could not query the database for the schema cache"), jadi diganti
 * kalimat umum. Detail aslinya tetap bisa dilihat di console/network.
 */
export function friendlyError(
  err: unknown,
  fallback = "Terjadi kesalahan. Coba lagi sebentar lagi.",
): string {
  if (err instanceof ApiError) {
    if (err.code === "TIMEOUT") return err.message;
    if (err.isNetworkError) {
      return "Tidak bisa terhubung ke server. Periksa koneksi internetmu, lalu coba lagi.";
    }
    if (err.status >= 500) {
      return "Server sedang bermasalah. Coba lagi dalam beberapa saat.";
    }
    if (err.status === 429) {
      return "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi.";
    }
    if (err.status === 404) return "Data yang kamu cari tidak ditemukan.";
    return err.message || fallback;
  }
  // `fetch` yang gagal di luar http client melempar TypeError.
  if (err instanceof TypeError) {
    return "Tidak bisa terhubung ke server. Periksa koneksi internetmu, lalu coba lagi.";
  }
  return fallback;
}
