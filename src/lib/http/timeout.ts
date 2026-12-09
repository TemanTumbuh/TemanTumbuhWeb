/**
 * Batas waktu request ke API. Tanpa ini, request yang menggantung di server
 * membuat UI loading selamanya (terjadi di server dev saat banyak request
 * datang bersamaan, mis. membuka/menduplikasi beberapa tab).
 */
export const REQUEST_TIMEOUT_MS = 20_000;
/** Upload gambar butuh waktu lebih lama (proses sharp + R2 di backend). */
export const UPLOAD_TIMEOUT_MS = 60_000;

/** Gabungkan signal pemanggil (mis. dari React Query) dengan batas waktu. */
export function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const timeout = AbortSignal.timeout(ms);
  if (!signal) return timeout;
  if (typeof AbortSignal.any === "function") return AbortSignal.any([signal, timeout]);

  // Browser lama tanpa AbortSignal.any.
  const controller = new AbortController();
  const forward = (source: AbortSignal) => () => controller.abort(source.reason);
  if (signal.aborted) controller.abort(signal.reason);
  signal.addEventListener("abort", forward(signal), { once: true });
  timeout.addEventListener("abort", forward(timeout), { once: true });
  return controller.signal;
}

/** `AbortSignal.timeout` membatalkan dengan DOMException bernama TimeoutError. */
export function isTimeoutError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "TimeoutError";
}
