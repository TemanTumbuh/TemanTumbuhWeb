/**
 * Tampil seketika saat pindah ke Jadwal Aktivitas, selagi halaman dimuat.
 * Bentuknya meniru judul + kartu agenda supaya tidak ada lompatan layout.
 */
export default function AgendaLoading() {
  return (
    <div
      className="bg-sage-50 w-full pt-32 pb-24 lg:pt-40 lg:pb-28"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Memuat jadwal aktivitas…</span>
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="mb-12 space-y-4">
          <div className="bg-sage-100 h-11 w-72 animate-pulse rounded-lg" />
          <div className="bg-sage-100 h-4 w-full max-w-lg animate-pulse rounded" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="border-sage-100 h-[260px] animate-pulse rounded-[24px] border bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
