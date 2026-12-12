"use client";

import React, { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { friendlyError } from "@/lib/http/friendlyError";
import { ROLE_RULES } from "@/services/roleService";
import type { Permission, Role } from "@/types/role.types";

export interface RoleFormValues {
  name: string;
  description: string | null;
  permissions: string[];
}

interface RoleFormDialogProps {
  /** Diisi = mode ubah. */
  role?: Role;
  permissions: Permission[];
  /** Lempar error untuk menampilkannya di form. */
  onSubmit: (values: RoleFormValues) => Promise<void>;
  onClose: () => void;
}

const FORM_ID = "role-form";

/** Kelompokkan permission per resource, mis. posts / categories. */
function groupByResource(perms: Permission[]) {
  const groups = new Map<string, Permission[]>();
  for (const p of perms) groups.set(p.resource, [...(groups.get(p.resource) ?? []), p]);
  return [...groups.entries()];
}

/**
 * Buat/ubah role beserta izinnya. Role superadmin otomatis punya semua izin,
 * jadi daftar centangnya dikunci.
 *
 * Hanya dirender saat terbuka, sehingga state selalu segar dari `role`.
 */
export default function RoleFormDialog({
  role,
  permissions,
  onSubmit,
  onClose,
}: RoleFormDialogProps) {
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [selected, setSelected] = useState<Set<string>>(() => new Set(role?.permissions ?? []));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locked = !!role?.is_superadmin;
  const nameTrimmed = name.trim();
  const nameInvalid = nameTrimmed.length > 0 && nameTrimmed.length < ROLE_RULES.nameMin;
  const canSubmit = nameTrimmed.length >= ROLE_RULES.nameMin;

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const toggleGroup = (keys: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (on) next.add(k);
        else next.delete(k);
      }
      return next;
    });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name: nameTrimmed,
        description: description.trim() || null,
        permissions: [...selected].sort(),
      });
    } catch (err) {
      setError(friendlyError(err, "Role gagal disimpan."));
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      dismissible={!submitting}
      title={role ? `Ubah Role: ${role.name}` : "Buat Role"}
      description="Role menentukan apa saja yang boleh dilakukan anggotanya."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" form={FORM_ID} loading={submitting} disabled={!canSubmit}>
            {submitting ? "Menyimpan…" : "Simpan"}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="grid gap-4" noValidate>
        <Input
          label="Nama"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={ROLE_RULES.nameMax}
          required
          placeholder="mis. Moderator"
          error={nameInvalid ? `Nama minimal ${ROLE_RULES.nameMin} karakter.` : undefined}
        />
        <Textarea
          label="Deskripsi"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={ROLE_RULES.descriptionMax}
          showCount
        />

        <fieldset className="grid gap-3" disabled={locked}>
          <legend className="text-sage-800 mb-1 text-sm font-medium">
            Izin {locked ? "" : `(${selected.size} dipilih)`}
          </legend>
          {locked ? (
            <p className="rounded-control bg-sage-50 text-sage-700 px-4 py-3 text-sm">
              Superadmin otomatis memiliki semua izin.
            </p>
          ) : (
            <div className="grid max-h-80 gap-3 overflow-y-auto pr-1">
              {groupByResource(permissions).map(([resource, perms]) => {
                const keys = perms.map((p) => p.key);
                const allOn = keys.every((k) => selected.has(k));
                return (
                  <div key={resource} className="rounded-xl border border-gray-200 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-semibold capitalize text-gray-800">
                        {resource}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleGroup(keys, !allOn)}
                        className="text-xs font-semibold text-brand-600 hover:underline"
                      >
                        {allOn ? "Hapus semua" : "Pilih semua"}
                      </button>
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {perms.map((p) => (
                        <label key={p.key} className="flex items-start gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={selected.has(p.key)}
                            onChange={() => toggle(p.key)}
                            className="mt-0.5 accent-brand-600"
                          />
                          <span>
                            <span className="font-mono text-xs text-gray-800">{p.key}</span>
                            {p.description && (
                              <span className="block text-xs text-gray-500">{p.description}</span>
                            )}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </fieldset>

        {error && (
          <p role="alert" className="rounded-control bg-danger-bg text-danger px-4 py-2.5 text-sm">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
