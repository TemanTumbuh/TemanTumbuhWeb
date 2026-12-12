"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import PageHeader from "@/components/admin/shared/PageHeader";
import DataTable from "@/components/admin/shared/DataTable";
import ConfirmDialog from "@/components/admin/shared/ConfirmDialog";
import RoleFormDialog, { type RoleFormValues } from "@/components/admin/roles/RoleFormDialog";
import { rolesKey, usePermissions, useRoles } from "@/hooks/useRoles";
import {
  createRole,
  deleteRole,
  setRolePermissions,
  updateRole,
} from "@/services/roleService";
import { friendlyError } from "@/lib/http/friendlyError";
import type { Role } from "@/types/role.types";
import type { TableColumn } from "@/types/admin.types";

type FormState = null | "new" | Role;

/** DataTable butuh id string; id role berupa angka. */
interface RoleRow {
  id: string;
  role: Role;
}

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

export default function RolesPage() {
  const queryClient = useQueryClient();
  const roles = useRoles();
  const permissions = usePermissions();
  const [form, setForm] = useState<FormState>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [notice, setNotice] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: rolesKey });

  const handleSubmit = async (values: RoleFormValues) => {
    if (form === "new") {
      await createRole(values);
    } else if (form) {
      const fields: { name?: string; description?: string | null } = {
        ...(values.name !== form.name && { name: values.name }),
        ...(values.description !== form.description && { description: values.description }),
      };
      if (Object.keys(fields).length) await updateRole(form.id, fields);
      if (!form.is_superadmin && !sameSet(values.permissions, form.permissions)) {
        await setRolePermissions(form.id, values.permissions);
      }
    }
    await refresh();
    setForm(null);
    setNotice({ tone: "ok", text: "Role tersimpan." });
  };

  const makeDefault = useMutation({
    mutationFn: (id: number) => updateRole(id, { is_default: true }),
    onSuccess: () => {
      refresh();
      setNotice({ tone: "ok", text: "Role default untuk user baru diperbarui." });
    },
    onError: (err) => setNotice({ tone: "error", text: friendlyError(err) }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteRole(id),
    onSuccess: () => {
      setDeleteTarget(null);
      refresh();
    },
    onError: (err) => {
      setDeleteTarget(null);
      setNotice({ tone: "error", text: friendlyError(err, "Role gagal dihapus.") });
    },
  });

  const columns: TableColumn<RoleRow>[] = [
    {
      key: "name",
      header: "Role",
      render: ({ role: row }) => (
        <div>
          <p className="font-semibold text-heading">{row.name}</p>
          {row.description && <p className="text-xs text-muted">{row.description}</p>}
        </div>
      ),
    },
    {
      key: "slug",
      header: "Slug",
      render: ({ role: row }) => <span className="font-mono text-sm text-muted">{row.slug}</span>,
    },
    {
      key: "permissions",
      header: "Izin",
      render: ({ role: row }) => (row.is_superadmin ? "Semua" : `${row.permissions.length} izin`),
    },
    {
      key: "flags",
      header: "Keterangan",
      render: ({ role: row }) => (
        <div className="flex flex-wrap gap-1.5">
          {row.is_superadmin && <Flag className="bg-purple-50 text-purple-700">Superadmin</Flag>}
          {row.is_default && <Flag className="bg-green-50 text-green-700">Default</Flag>}
          {row.is_system && <Flag className="bg-gray-100 text-gray-600">Sistem</Flag>}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: ({ role: row }) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setForm(row);
            }}
            aria-label={`Ubah role ${row.name}`}
            className="rounded-lg p-1.5 text-muted hover:bg-admin-bg hover:text-primary"
          >
            <Pencil size={16} />
          </button>
          {!row.is_default && !row.is_superadmin && (
            <button
              type="button"
              onClick={() => makeDefault.mutate(row.id)}
              disabled={makeDefault.isPending}
              aria-label={`Jadikan ${row.name} role default`}
              title="Jadikan role default untuk user baru"
              className="rounded-lg p-1.5 text-muted hover:bg-admin-bg hover:text-primary disabled:opacity-50"
            >
              <Star size={16} />
            </button>
          )}
          {!row.is_system && !row.is_default && (
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setDeleteTarget(row);
              }}
              aria-label={`Hapus role ${row.name}`}
              className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Roles & Permissions"
        subtitle="Atur role anggota dan izin yang dimiliki tiap role."
        actions={
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setForm("new");
            }}
            disabled={!permissions.data}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
          >
            <Plus size={16} />
            Create Role
          </button>
        }
      />

      {(roles.isError || notice) && (
        <p
          role={notice?.tone === "ok" ? "status" : "alert"}
          className={`rounded-2xl px-5 py-3 text-sm ${
            notice?.tone === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {notice?.text ?? friendlyError(roles.error, "Role gagal dimuat.")}
        </p>
      )}

      <DataTable
        title="All Roles"
        columns={columns}
        data={(roles.data ?? []).map((role) => ({ id: String(role.id), role }))}
        loading={roles.isPending}
        emptyMessage="Belum ada role."
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Role"
        message={`Hapus role "${deleteTarget?.name ?? ""}"? Role yang masih dipakai user tidak bisa dihapus.`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        loading={remove.isPending}
        onConfirm={() => deleteTarget && remove.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      {form && (
        <RoleFormDialog
          role={form === "new" ? undefined : form}
          permissions={permissions.data ?? []}
          onSubmit={handleSubmit}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}

function Flag({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>{children}</span>
  );
}
