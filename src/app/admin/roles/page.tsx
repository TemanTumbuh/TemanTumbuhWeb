"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import ActionButton from "@/components/admin/shared/ActionButton";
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
      setNotice({ tone: "ok", text: "Role default untuk anggota baru diperbarui." });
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
      header: "Aksi",
      render: ({ role: row }) => (
        <div className="flex items-center gap-2">
          <ActionButton
            kind="edit"
            label={`Ubah role ${row.name}`}
            onClick={() => {
              setNotice(null);
              setForm(row);
            }}
          />
          {!row.is_default && !row.is_superadmin && (
            <ActionButton
              kind="default"
              label={`Jadikan ${row.name} role default`}
              title="Jadikan role default untuk anggota baru"
              onClick={() => makeDefault.mutate(row.id)}
              disabled={makeDefault.isPending}
            />
          )}
          {!row.is_system && !row.is_default && (
            <ActionButton
              kind="delete"
              label={`Hapus role ${row.name}`}
              onClick={() => {
                setNotice(null);
                setDeleteTarget(row);
              }}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Role & Izin"
        subtitle="Atur role anggota dan izin yang dimiliki tiap role."
        actions={
          <Button
            icon={<Plus size={16} aria-hidden="true" />}
            onClick={() => {
              setNotice(null);
              setForm("new");
            }}
            disabled={!permissions.data}
          >
            Buat Role
          </Button>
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
        title="Semua Role"
        columns={columns}
        data={(roles.data ?? []).map((role) => ({ id: String(role.id), role }))}
        loading={roles.isPending}
        emptyMessage="Belum ada role."
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Role"
        message={`Hapus role "${deleteTarget?.name ?? ""}"? Role yang masih dipakai anggota tidak bisa dihapus.`}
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
