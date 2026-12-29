"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import type { User, AuthContextType } from "@/types/feed.types";
import * as authService from "@/services/authService";
import { normalizeUser } from "@/lib/normalize/user";
import { refreshAccessToken } from "@/lib/auth/refresh";
import {
  clearSession,
  getRefreshToken,
  REFRESH_TOKEN_KEY,
  SESSION_ENDED_EVENT,
  setAccessToken,
  setSession,
} from "@/lib/auth/tokenStore";
import {
  announceAccessToken,
  initTabSync,
  requestAccessTokenFromOtherTabs,
} from "@/lib/auth/tabSync";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type SessionStatus = "restoring" | "ready";

/**
 * Sesi login dari backend.
 *
 * Access token hanya di memori, jadi setiap kali halaman dimuat sesi
 * dipulihkan: pinjam access token dari tab lain yang sudah login (lihat
 * lib/auth/tabSync), atau bila tidak ada, `POST /auth/refresh`. Lalu
 * `GET /auth/me` (token pinjaman yang kedaluwarsa di-refresh otomatis oleh
 * http client).
 * Selama itu `isReady` false. Server & render client pertama sama-sama
 * "restoring" dengan user null, jadi tidak ada hydration mismatch.
 */
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SessionStatus>("restoring");
  const [hasLoggedOut, setHasLoggedOut] = useState(false);

  // Pulihkan sesi saat aplikasi dimuat.
  useEffect(() => {
    let cancelled = false;

    initTabSync();

    (async () => {
      try {
        if (!getRefreshToken()) throw new Error("Belum login.");
        const borrowed = await requestAccessTokenFromOtherTabs();
        if (borrowed) setAccessToken(borrowed);
        // Melempar bila token sudah dicabut.
        else await refreshAccessToken();
        const dto = await authService.me();
        if (!cancelled) setCurrentUser(normalizeUser(dto));
      } catch {
        // Tidak ada sesi, atau server tidak terjangkau. refreshAccessToken
        // sendiri yang menghapus token bila ditolak server; saat server mati
        // token dibiarkan supaya sesi pulih di muatan berikutnya.
        if (!cancelled) setCurrentUser(null);
      } finally {
        if (!cancelled) setStatus("ready");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Logout di tab lain menghapus refresh token di localStorage → ikut keluar.
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === REFRESH_TOKEN_KEY && !e.newValue) {
        setAccessToken(null);
        setCurrentUser(null);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Refresh ditolak server di tab ini (kedaluwarsa atau dicabut) → keluar.
  useEffect(() => {
    const handleEnded = () => setCurrentUser(null);
    window.addEventListener(SESSION_ENDED_EVENT, handleEnded);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, handleEnded);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    setSession(result);
    announceAccessToken(result.accessToken);
    const user = normalizeUser(result.user);
    setHasLoggedOut(false);
    setCurrentUser(user);
    return user;
  }, []);

  const register = useCallback(
    async (input: Parameters<AuthContextType["register"]>[0]) => {
      const result = await authService.register(input);
      setSession(result);
      announceAccessToken(result.accessToken);
      const user = normalizeUser(result.user);
      setHasLoggedOut(false);
      setCurrentUser(user);
      return user;
    },
    [],
  );

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    // Sesi lokal dihapus dulu supaya UI langsung keluar, walau server lambat.
    clearSession();
    setHasLoggedOut(true);
    setCurrentUser(null);
    if (refreshToken) {
      try {
        await authService.logout(refreshToken);
      } catch {
        /* best-effort: token tetap kedaluwarsa sendiri di server */
      }
    }
  }, []);

  const updateUser = useCallback((patch: Partial<User>) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isLoggedIn: !!currentUser,
        isReady: status === "ready",
        login,
        register,
        logout,
        hasLoggedOut,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext must be used within AuthProvider");
  }

  return context;
};
