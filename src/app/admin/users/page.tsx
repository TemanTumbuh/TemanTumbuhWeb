"use client";

import React, { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import UserAvatar from "@/components/UserAvatar";
import PageHeader from "@/components/admin/shared/PageHeader";
import StatsCard from "@/components/admin/shared/StatsCard";
import DataTable from "@/components/admin/shared/DataTable";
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
      setNotice(friendlyError(err, "User gagal dihapus."));
    },
  });

  const roleName = (id: number | null) => {
    if (id == null) return "-";
    return roles.data?.find((r) => r.id === id)?.name ?? `Role #${id}`;
  };

  const users = usersQuery.data?.users ?? [];
  const meta = usersQuery.data?.meta;

  const columns: TableColumn<UserDto>[] = [
    {
      key: "member",
      header: "Member",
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
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold uppercase text-gray-600">
          {roleName(row.role_id)}
        </span>
      ),
    },
    {
      key: "joinedDate",
      header: "Joined Date",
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
            <Link
              href={`/u/${row.id}`}
              aria-label={`Lihat profil ${row.username}`}
              className="rounded-lg p-1.5 text-muted hover:bg-admin-bg hover:text-primary"
            >
              <Eye size={16} />
            </Link>
            <button
              type="button"
              onClick={() => setEditing(row)}
              aria-label={`Kelola ${row.username}`}
              className="rounded-lg p-1.5 text-muted hover:bg-admin-bg hover:text-primary"
            >
              <Pencil size={16} />
            </button>
            {!isSelf && (
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  setDeleteTarget(row);
                }}
                aria-label={`Hapus ${row.username}`}
                className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="User Management"
        subtitle="View and manage all registered users in the Teman Tumbuh ecosystem."
      />

      {/* Hanya angka yang tersedia dari API; statistik pertumbuhan & aktivitas
          masuk Dashboard (Fase 2). */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <StatsCard label="Total Users" value={meta ? meta.total.toLocaleString("id-ID") : "-"} />
        <StatsCard label="Roles" value={roles.data ? roles.data.length : "-"} />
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
              label: "Sort",
              value: sort,
              onChange: (value) => {
                setSort(value as SortKey);
                setPage(1);
              },
              options: [
                { value: "recent", label: "Recently Added" },
                { value: "oldest", label: "Oldest First" },
                { value: "name", label: "Username A–Z" },
              ],
            },
          ]}
        />

        {(usersQuery.isError || notice) && (
          <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
            {notice ?? friendlyError(usersQuery.error, "Daftar user gagal dimuat.")}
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
          label="users"
        />
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus User"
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
        © 2026 Teman Tumbuh Ecosystem. All rights reserved.
      </p>
    </div>
  );
}
