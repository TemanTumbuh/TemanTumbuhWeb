"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import type { User } from "@/types/feed.types";
import type { UserDto } from "@/lib/normalize/user";
import UserAvatar from "@/components/UserAvatar";
import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { ApiError } from "@/lib/http";
import { friendlyError } from "@/lib/http/friendlyError";
import { PROFILE_RULES, updateProfile, type UpdateProfileInput } from "@/services/userService";

interface EditProfileDialogProps {
  user: User;
  /** Dipanggil dengan data user terbaru dari server setelah berhasil disimpan. */
  onSaved: (dto: UserDto) => void;
  onClose: () => void;
}

const FORM_ID = "edit-profile-form";

type FieldErrors = Partial<Record<"username" | "bio", string>>;

/** Ubah error API jadi pesan per kolom (409 username, ValidationError Zod). */
function toFieldErrors(err: unknown): FieldErrors {
  if (!(err instanceof ApiError)) return {};
  if (err.status === 409) return { username: "Nama pengguna ini sudah dipakai. Coba yang lain." };
  const fields: FieldErrors = {};
  for (const d of err.details) {
    if (d.field === "username") {
      fields.username = `Nama pengguna ${PROFILE_RULES.usernameMin}–${PROFILE_RULES.usernameMax} karakter.`;
    }
    if (d.field === "bio") fields.bio = `Bio maksimal ${PROFILE_RULES.bioMax} karakter.`;
  }
  return fields;
}

/**
 * Form edit profil di atas komponen `Dialog` (focus trap, Esc, klik latar,
 * pengembalian fokus).
 *
 * Komponen ini HANYA dirender saat dialog terbuka (lihat pemanggilnya). Jadi
 * isi form otomatis segar dari `user` lewat initializer useState setiap kali
 * dibuka — tidak perlu menyinkronkan state di dalam useEffect.
 */
export default function EditProfileDialog({ user, onSaved, onClose }: EditProfileDialogProps) {
  const [username, setUsername] = useState(user.username ?? "");
  const [bio, setBio] = useState(user.bio ?? "");

  const save = useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfile(user.id, input),
    onSuccess: onSaved,
  });

  const fieldErrors = toFieldErrors(save.error);
  const generalError =
    save.isError && Object.keys(fieldErrors).length === 0
      ? friendlyError(save.error, "Profil gagal disimpan.")
      : null;

  const usernameTrimmed = username.trim();
  const usernameTooShort = usernameTrimmed.length < PROFILE_RULES.usernameMin;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (usernameTooShort || save.isPending) return;

    // Kirim hanya yang berubah.
    const input: UpdateProfileInput = {};
    if (usernameTrimmed !== (user.username ?? "")) input.username = usernameTrimmed;
    const bioTrimmed = bio.trim();
    if (bioTrimmed !== (user.bio ?? "")) input.bio = bioTrimmed || null;

    if (Object.keys(input).length === 0) {
      onClose();
      return;
    }
    save.mutate(input);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!save.isPending}
      title="Edit Profil"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
            Batal
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            loading={save.isPending}
            disabled={usernameTooShort}
          >
            Simpan
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="grid gap-4" noValidate>
        {/* Foto profil — upload dari perangkat menunggu endpoint backend (gap N13). */}
        <div className="flex items-center gap-4">
          <UserAvatar src={user.avatar} name={user.name} size={64} />
          <div className="min-w-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<Camera size={15} />}
              disabled
              aria-describedby="avatar-upload-note"
            >
              Ganti Foto
            </Button>
            <p id="avatar-upload-note" className="mt-1.5 text-xs text-sage-500">
              Upload foto dari perangkat segera hadir.
            </p>
          </div>
        </div>

        <Input
          label="Nama Pengguna"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="temantumbuh_123"
          minLength={PROFILE_RULES.usernameMin}
          maxLength={PROFILE_RULES.usernameMax}
          error={
            fieldErrors.username ??
            (usernameTrimmed.length > 0 && usernameTooShort
              ? `Minimal ${PROFILE_RULES.usernameMin} karakter.`
              : undefined)
          }
          required
        />

        <Textarea
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={3}
          maxLength={PROFILE_RULES.bioMax}
          showCount
          placeholder="Ceritakan sedikit tentang dirimu"
          error={fieldErrors.bio}
        />

        {generalError && (
          <p role="alert" className="rounded-control bg-danger-bg text-danger px-3 py-2 text-sm">
            {generalError}
          </p>
        )}
      </form>
    </Dialog>
  );
}
