import { http, unwrapData } from "@/lib/http";

/** `GET /api/v1/stats/overview`: hitungan total, bukan per periode. */
export interface StatsOverview {
  users: {
    total: number;
    /** Akun yang tidak dinonaktifkan (bukan "sedang online"). */
    active: number;
    inactive: number;
  };
  posts: number;
  /** Termasuk balasan. */
  comments: number;
}

/** Butuh permission `stats:read`. */
export async function getStatsOverview(signal?: AbortSignal): Promise<StatsOverview> {
  return unwrapData<StatsOverview>(
    await http.get("/api/v1/stats/overview", { auth: true, signal }),
  );
}
