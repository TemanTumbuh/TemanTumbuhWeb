"use client";

import React, { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import PageHeader from "@/components/admin/shared/PageHeader";
import DataTable from "@/components/admin/shared/DataTable";
import StatusBadge from "@/components/admin/shared/StatusBadge";
import Pagination from "@/components/admin/shared/Pagination";
import ConfirmDialog from "@/components/admin/shared/ConfirmDialog";
import CategoryFormDialog from "@/components/admin/categories/CategoryFormDialog";
import {
  useAdminCategories,
  useDeleteCategory,
  useSaveCategory,
} from "@/hooks/useAdminCategories";
import { friendlyError } from "@/lib/http/friendlyError";
import type { CategoryInput } from "@/services/categoryService";
import type { Category } from "@/types/post.types";
import type { TableColumn } from "@/types/admin.types";

const PER_PAGE = 8;

/** `null` = dialog tertutup, `"new"` = buat baru, objek = ubah. */
type FormState = null | "new" | Category;

export default function FeedCategoriesPage() {
  const categoriesQuery = useAdminCategories();
  const saveCategory = useSaveCategory();
  const removeCategory = useDeleteCategory();

  const [page, setPage] = useState(1);
  const [form, setForm] = useState<FormState>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Backend mengirim semua kategori sekaligus; paginasi di sisi FE.
  const categories = categoriesQuery.data ?? [];
  const totalPages = Math.max(1, Math.ceil(categories.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = categories.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  // Error dilempar lagi supaya dialog menampilkannya di form.
  const handleSubmit = async (data: Partial<CategoryInput>) => {
    await saveCategory.mutateAsync({
      id: form && form !== "new" ? form.id : undefined,
      data,
    });
    setForm(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setNotice(null);
    removeCategory.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
      onError: (err) => {
        setDeleteTarget(null);
        setNotice(friendlyError(err, "Kategori gagal dihapus."));
      },
    });
  };

  const columns: TableColumn<Category>[] = [
    {
      key: "name",
      header: "Category Name",
      render: (row) => <span className="text-heading font-medium">{row.name}</span>,
    },
    {
      key: "slug",
      header: "Slug",
      render: (row) => <span className="text-muted font-mono text-sm">{row.slug}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge
          status={row.isActive ? "active" : "inactive"}
          label={row.isActive ? "Aktif" : "Nonaktif"}
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setForm(row)}
            aria-label={`Ubah kategori ${row.name}`}
            className="text-muted hover:bg-admin-bg hover:text-primary rounded-lg p-1.5"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Hapus kategori ${row.name}`}
            className="text-muted rounded-lg p-1.5 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Feed Categories"
        subtitle="Manage the dynamic categories for the Teman Tumbuh activity feed."
        actions={
          <button
            type="button"
            onClick={() => setForm("new")}
            className="bg-primary hover:bg-primary-hover flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Plus size={16} />
            Create Category
          </button>
        }
      />

      {(categoriesQuery.isError || notice) && (
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
          {notice ?? friendlyError(categoriesQuery.error, "Kategori gagal dimuat.")}
        </p>
      )}

      <DataTable
        title="All Categories"
        columns={columns}
        data={pageRows}
        loading={categoriesQuery.isPending}
        emptyMessage="Belum ada kategori."
      />

      <Pagination
        page={currentPage}
        totalPages={totalPages}
        total={categories.length}
        perPage={PER_PAGE}
        onPageChange={setPage}
        label="categories"
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Kategori"
        message={`Hapus kategori "${deleteTarget?.name ?? ""}"? Postingan di kategori ini tidak ikut terhapus, tapi jadi tanpa kategori.`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        loading={removeCategory.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {form && (
        <CategoryFormDialog
          category={form === "new" ? undefined : form}
          onSubmit={handleSubmit}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
