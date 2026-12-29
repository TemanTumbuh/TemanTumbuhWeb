"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import UserAvatar from "@/components/UserAvatar";
import { assignUserRole, setUserActive } from "@/services/adminUserService";
import { friendlyError } from "@/lib/http/friendlyError";
import type { UserDto } from "@/lib/normalize/user";
import type { Role } from "@/types/role.types";

interface ManageUserDialogProps {
  user: UserDto;
  roles: Role[];
  /** Admin tidak boleh menonaktifkan / menurunkan dirinya sendiri dari sini. */
  isSelf: boolean;
  onSaved: () => void;
  onClose: () => void;
}

const FORM_ID = "manage-user-form";

/**
 * Ubah role (`PUT /api/users/:id/role`) dan status aktif
 * (`PATCH /api/users/:id`). Hanya bagian yang berubah yang dikirim.
 */
export default function ManageUserDialog({
  user,
  roles,
  isSelf,
  onSaved,
  onClose,
}: ManageUserDialogProps) {
  const [roleId, setRoleId] = useState(user.role_id ? String(user.role_id) : "");
  const [active, setActive] = useState(user.is_active);

  const roleChanged = roleId !== "" && Number(roleId) !== user.role_id;
  const statusChanged = active !== user.is_active;

  const save = useMutation({
    mutationFn: async () => {
      if (roleChanged) await assignUserRole(user.id, Number(roleId));
      if (statusChanged) {
        const updated = await setUserActive(user.id, active);
        // Backend mengabaikan is_active tanpa permission users:manage_status.
        if (updated.is_active !== active) {
          throw new Error("Akunmu tidak punya izin mengubah status anggota.");
        }
      }
    },
    onSuccess: () => {
      onSaved();
      onClose();
    },
    // Sebagian bisa sudah tersimpan (mis. role) sebelum langkah berikutnya gagal.
    onError: onSaved,
  });

  const roleOptions = [
    ...(user.role_id && !roles.some((r) => r.id === user.role_id)
      ? [{ value: String(user.role_id), label: `Role #${user.role_id}` }]
      : []),
    ...roles.map((r) => ({ value: String(r.id), label: r.name })),
  ];

  return (
    <Dialog
      open
      onClose={onClose}
      size="md"
      dismissible={!save.isPending}
      title="Kelola Anggota"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
            Batal
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            loading={save.isPending}
            disabled={!roleChanged && !statusChanged}
          >
            {save.isPending ? "Menyimpan…" : "Simpan"}
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="flex items-center gap-3">
          <UserAvatar src={user.avatar_url ?? undefined} name={user.username} size={44} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-heading">{user.username}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
        </div>

        <Select
          label="Role"
          value={roleId}
          onChange={(e) => setRoleId(e.target.value)}
          options={roleOptions}
          disabled={isSelf || roles.length === 0}
          hint={
            isSelf
              ? "Role akunmu sendiri tidak bisa diubah dari sini."
              : roles.length === 0
                ? "Daftar role tidak bisa dimuat (butuh izin roles:read)."
                : undefined
          }
        />

        <Select
          label="Status"
          value={active ? "active" : "inactive"}
          onChange={(e) => setActive(e.target.value === "active")}
          options={[
            { value: "active", label: "Aktif" },
            { value: "inactive", label: "Nonaktif" },
          ]}
          disabled={isSelf}
          hint="Catatan: backend belum memblokir login akun nonaktif."
        />

        {save.isError && (
          <p role="alert" className="rounded-control bg-danger-bg text-danger px-4 py-2.5 text-sm">
            {friendlyError(save.error, save.error.message || "Perubahan gagal disimpan.")}
          </p>
        )}
      </form>
    </Dialog>
  );
}
