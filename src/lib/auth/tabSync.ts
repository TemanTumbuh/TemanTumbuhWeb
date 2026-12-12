import { getAccessToken, setAccessToken } from "./tokenStore";

/**
 * Berbagi access token antar-tab lewat BroadcastChannel.
 *
 * Access token hanya disimpan di memori, jadi dulu setiap tab baru (termasuk
 * duplikat tab) harus memanggil `POST /auth/refresh`. Itu merotasi refresh
 * token bersama dan menambah antrean request ke server. Sekarang tab baru
 * lebih dulu meminta token ke tab lain yang sudah login; refresh hanya
 * dipakai bila tidak ada tab lain yang menjawab.
 */
type Message = { type: "need-token" } | { type: "token"; accessToken: string };

const CHANNEL_NAME = "tt.auth";
let channel: BroadcastChannel | null = null;
const waiters = new Set<(token: string) => void>();

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<Message>) => {
      const msg = event.data;
      if (msg?.type === "need-token") {
        const token = getAccessToken();
        if (token)
          channel?.postMessage({ type: "token", accessToken: token } satisfies Message);
      } else if (msg?.type === "token" && msg.accessToken) {
        // Tab lain baru refresh / menjawab permintaan: pakai token terbarunya.
        setAccessToken(msg.accessToken);
        waiters.forEach((resolve) => resolve(msg.accessToken));
      }
    };
  }
  return channel;
}

/** Siapkan listener sedini mungkin supaya tab ini bisa menjawab tab lain. */
export function initTabSync(): void {
  getChannel();
}

/** Umumkan token baru (setelah login / refresh) ke tab lain. */
export function announceAccessToken(accessToken: string): void {
  getChannel()?.postMessage({ type: "token", accessToken } satisfies Message);
}

/**
 * Minta access token ke tab lain. `null` bila tidak ada yang menjawab dalam
 * `waitMs` (tidak ada tab lain yang login).
 */
export function requestAccessTokenFromOtherTabs(waitMs = 300): Promise<string | null> {
  const ch = getChannel();
  if (!ch) return Promise.resolve(null);

  return new Promise((resolve) => {
    const done = (token: string | null) => {
      clearTimeout(timer);
      waiters.delete(done);
      resolve(token);
    };
    const timer = setTimeout(() => done(null), waitMs);
    waiters.add(done);
    ch.postMessage({ type: "need-token" } satisfies Message);
  });
}
