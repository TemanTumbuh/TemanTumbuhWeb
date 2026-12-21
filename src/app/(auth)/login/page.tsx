"use client";

import { getAuthConfig } from "@/config/authConfig";
import AuthShell from "@/components/auth/AuthShell";
import AuthForm from "@/components/auth/AuthForm";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { consumeSessionEnded } from "@/lib/auth/tokenStore";

export default function LoginPage() {
  const config = getAuthConfig("login");
  const { login, isLoggedIn, currentUser } = useAuth();
  const router = useRouter();
  // Sesi sebelumnya diputus server (lihat markSessionEnded). Dibaca sekali
  // saat mount; sessionStorage tidak ada di server, jadi lewat effect.
  const [sessionEnded, setSessionEnded] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- baca storage sekali setelah hydration
    if (consumeSessionEnded()) setSessionEnded(true);
  }, []);

  // Satu-satunya tempat redirect: setelah login berhasil, dan juga bila user
  // yang sudah login membuka /login.
  useEffect(() => {
    if (isLoggedIn) {
      router.replace(currentUser?.role === "admin" ? "/admin" : "/feed");
    }
  }, [isLoggedIn, currentUser, router]);

  // Error (mis. email/kata sandi salah) dilempar ke AuthForm untuk ditampilkan.
  const handleLogin = async (formData: FormData) => {
    await login(
      String(formData.get("email") ?? "").trim(),
      String(formData.get("password") ?? ""),
    );
  };

  return (
    <AuthShell
      title={config.title}
      alternatePrompt={config?.alternatePrompt || ""}
      alternateHref={config?.alternateHref || "/register"}
      alternateLabel={config?.alternateLabel || ""}
    >
      {sessionEnded && (
        <div
          role="status"
          className="mt-6 rounded-lg bg-amber-50 px-3 py-2.5 text-[0.75rem] text-amber-800 sm:mt-7 sm:px-4"
        >
          Sesimu sudah berakhir. Bisa jadi akunmu baru saja dipakai masuk di perangkat lain.
          Silakan masuk lagi.
        </div>
      )}
      <AuthForm type="login" onSubmit={handleLogin} />
    </AuthShell>
  );
}
