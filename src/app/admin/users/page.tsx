"use client";

import React, { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Users } from "lucide-react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import UserAvatar from "@/components/UserAvatar";
import ActionButton from "@/components/admin/shared/ActionButton";
import PageHeader from "@/components/admin/shared/PageHeader";
import StatsCard from "@/components/admin/shared/StatsCard";
import DataTable from "@/components/admin/shared/DataTable";
import RoleBadge from "@/components/admin/shared/RoleBadge";
import StatusBadge from "@/components/admin/shared/StatusBadge";
import Pagination from "@/components/admin/shared/Pagination";
import FilterBar from "@/components/admin/shared/FilterBar";
import ConfirmDialog from "@/components/admin/shared/ConfirmDialog";
import ManageUserDialog from "@/components/admin/users/ManageUserDialog";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { deleteUser, listUsers } from "@/services/adminUserService";
import { friendlyError } from "@/lib/http/friendlyError";
import type { UserDto } from "@/lib/normalize/user";
import type { TableColumn } from "@/types/admin.types";

const PER_PAGE = 10;

type SortKey = "recent" | "oldest" | "name";
const SORTS: Record<SortKey, { order: "asc" | "desc"; orderBy: "created_at" | "username" }> = {
  recent: { order: "desc", orderBy: "created_at" },
  oldest: { order: "asc", orderBy: "created_at" },
  name: { order: "asc", orderBy: "username" },
};

const joinedFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function UserManagementPage() {
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const roles = useRoles();

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortKey>("recent");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<UserDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserDto | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Request baru dikirim setelah admin berhenti mengetik 300ms.
  const debouncedSearch = useDebouncedValue(search, 300);

  const usersQuery = useQuery({
    queryKey: ["users", "admin", { page, sort, search: debouncedSearch }],
    queryFn: ({ signal }) =>
      listUsers({ page, limit: PER_PAGE, search: debouncedSearch, ...SORTS[sort], signal }),
    // Tabel lama tetap tampil selagi halaman/pencarian berikutnya dimuat.
    placeholderData: keepPreviousData,
  });

  const refreshUsers = () => queryClient.invalidateQueries({ queryKey: ["users", "admin"] });

  const remove = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      setDeleteTarget(null);
      refreshUsers();
    },
    onError: (err) => {
      setDeleteTarget(null);
      setNotice(friendlyError(err, "Anggota gagal dihapus."));
    },
  });

  const users = usersQuery.data?.users ?? [];
  const meta = usersQuery.data?.meta;

  const columns: TableColumn<UserDto>[] = [
    {
      key: "member",
      header: "Anggota",
      render: (row) => (
        <div className="flex items-center gap-3">
          <UserAvatar src={row.avatar_url ?? undefined} name={row.username} size={36} />
          <div>
            <p className="font-semibold text-heading">{row.username}</p>
            <p className="text-xs text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (row) => (
        <RoleBadge
          role={roles.data?.find((r) => r.id === row.role_id)}
          fallback={row.role_id == null ? "-" : `Role #${row.role_id}`}
        />
      ),
    },
    {
      key: "joinedDate",
      header: "Bergabung",
      render: (row) => joinedFormat.format(new Date(row.created_at)),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge
          status={row.is_active ? "active" : "inactive"}
          label={row.is_active ? "Aktif" : "Nonaktif"}
        />
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      render: (row) => {
        const isSelf = row.id === currentUser?.id;
        return (
          <div className="flex items-center gap-2">
            <ActionButton
              kind="view"
              label={`Lihat profil ${row.username}`}
              href={`/u/${row.id}`}
            />
            <ActionButton
              kind="edit"
              label={`Kelola ${row.username}`}
              onClick={() => setEditing(row)}
            />
            {!isSelf && (
              <ActionButton
                kind="delete"
                label={`Hapus ${row.username}`}
                onClick={() => {
                  setNotice(null);
                  setDeleteTarget(row);
                }}
              />
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Kelola Anggota"
        subtitle="Lihat dan kelola semua akun yang terdaftar di Teman Tumbuh."
      />

      {/* Hanya angka yang tersedia dari API; statistik pertumbuhan & aktivitas
          masuk Dashboard (Fase 2). */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <StatsCard
          label="Total Anggota"
          value={meta ? meta.total.toLocaleString("id-ID") : "-"}
          icon={<Users size={24} />}
        />
        <StatsCard
          label="Jumlah Role"
          value={roles.data ? roles.data.length : "-"}
          icon={<ShieldCheck size={24} />}
          tone="purple"
        />
      </div>

      <div className="space-y-4">
        <FilterBar
          search={{
            value: search,
            onChange: (value) => {
              setSearch(value);
              setPage(1);
            },
            label: "Cari anggota berdasarkan username atau email",
            placeholder: "Cari username atau email…",
          }}
          filters={[
            {
              id: "sort",
              label: "Urutkan",
              value: sort,
              onChange: (value) => {
                setSort(value as SortKey);
                setPage(1);
              },
              options: [
                { value: "recent", label: "Terbaru" },
                { value: "oldest", label: "Terlama" },
                { value: "name", label: "Username A–Z" },
              ],
            },
          ]}
        />

        {(usersQuery.isError || notice) && (
          <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
            {notice ?? friendlyError(usersQuery.error, "Daftar anggota gagal dimuat.")}
          </p>
        )}

        <DataTable
          columns={columns}
          data={users}
          loading={usersQuery.isPending}
          emptyMessage={
            debouncedSearch.trim()
              ? `Tidak ada anggota yang cocok dengan "${debouncedSearch.trim()}".`
              : "Belum ada anggota."
          }
        />

        <Pagination
          page={meta?.page ?? 1}
          totalPages={meta?.totalPages ?? 1}
          total={meta?.total ?? 0}
          perPage={PER_PAGE}
          onPageChange={setPage}
          label="anggota"
        />
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Anggota"
        message={`Hapus akun "${deleteTarget?.username ?? ""}" secara permanen? Tindakan ini tidak bisa dibatalkan.`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        loading={remove.isPending}
        onConfirm={() => deleteTarget && remove.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      {editing && (
        <ManageUserDialog
          user={editing}
          roles={roles.data ?? []}
          isSelf={editing.id === currentUser?.id}
          onSaved={refreshUsers}
          onClose={() => setEditing(null)}
        />
      )}

      <p className="text-center text-xs text-muted">
        © 2026 Teman Tumbuh. Hak cipta dilindungi.
      </p>
    </div>
  );
}
