/**
 * Cadangan untuk halaman publik yang tidak punya loading sendiri: muncul
 * seketika saat navigasi supaya klik menu tidak terasa macet.
 */
export default function MainLoading() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center pt-24"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Memuat halaman…</span>
      <div className="border-sage-100 border-t-brand-600 h-10 w-10 animate-spin rounded-full border-4" />
    </div>
  );
}
