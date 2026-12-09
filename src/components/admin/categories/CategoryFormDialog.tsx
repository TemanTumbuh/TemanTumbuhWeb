"use client";

import React, { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { ApiError } from "@/lib/http";
import { friendlyError } from "@/lib/http/friendlyError";
import { CATEGORY_RULES, type CategoryInput } from "@/services/categoryService";
import type { Category } from "@/types/post.types";

interface CategoryFormDialogProps {
  /** Diisi = mode ubah. Kosong = buat baru. */
  category?: Category;
  /** Lempar error untuk menampilkan pesan di form (mis. slug duplikat). */
  onSubmit: (data: Partial<CategoryInput>) => Promise<void>;
  onClose: () => void;
}

const FORM_ID = "category-form";

/** "Self Care & Wellness" → "self-care-wellness" */
function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, CATEGORY_RULES.slugMax);
}

/**
 * Form buat/ubah kategori feed.
 *
 * Backend hanya menyimpan nama, slug, dan status aktif. Field deskripsi dan
 * warna dari desain lama dihapus karena tidak bisa disimpan (lihat N6 di
 * Gap Backend).
 *
 * Komponen ini HANYA dirender saat terbuka (lihat pemanggilnya), sehingga isi
 * form selalu segar tanpa perlu reset state di useEffect.
 */
export default function CategoryFormDialog({
  category,
  onSubmit,
  onClose,
}: CategoryFormDialogProps) {
  const isEdit = !!category;
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  // Slug mengikuti nama sampai admin mengeditnya sendiri. Saat mengubah,
  // slug lama dipertahankan supaya filter yang sudah dibagikan tidak rusak.
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugTaken, setSlugTaken] = useState(false);

  const nameTrimmed = name.trim();
  const nameInvalid =
    nameTrimmed.length > 0 && nameTrimmed.length < CATEGORY_RULES.nameMin;
  const slugInvalid =
    slug.length > 0 &&
    (slug.length < CATEGORY_RULES.slugMin || !CATEGORY_RULES.slugPattern.test(slug));
  const canSubmit =
    nameTrimmed.length >= CATEGORY_RULES.nameMin && !!slug && !slugInvalid;

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);
    setSlugTaken(false);

    // Saat mengubah, kirim hanya yang berubah.
    const data: Partial<CategoryInput> = isEdit
      ? {
          ...(nameTrimmed !== category.name && { name: nameTrimmed }),
          ...(slug !== category.slug && { slug }),
          ...(isActive !== category.isActive && { is_active: isActive }),
        }
      : { name: nameTrimmed, slug, is_active: isActive };

    if (isEdit && Object.keys(data).length === 0) {
      onClose();
      return;
    }

    try {
      await onSubmit(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setSlugTaken(true);
      else setError(friendlyError(err, "Gagal menyimpan kategori."));
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      dismissible={!submitting}
      title={isEdit ? "Ubah Kategori" : "Buat Kategori"}
      description="Kategori dipakai untuk mengelompokkan postingan di feed."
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
          onChange={(e) => handleNameChange(e.target.value)}
          maxLength={CATEGORY_RULES.nameMax}
          required
          placeholder="mis. Self Care"
          error={
            nameInvalid ? `Nama minimal ${CATEGORY_RULES.nameMin} karakter.` : undefined
          }
        />

        <Input
          label="Slug"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlugTaken(false);
            setSlug(e.target.value.toLowerCase());
          }}
          maxLength={CATEGORY_RULES.slugMax}
          required
          placeholder="self-care"
          className="font-mono"
          error={
            slugTaken
              ? "Slug ini sudah dipakai kategori lain."
              : slugInvalid
                ? "Minimal 2 karakter: huruf kecil, angka, dan tanda hubung (tidak di awal/akhir)."
                : undefined
          }
          hint={
            isEdit
              ? "Dipakai di URL & filter feed. Mengubahnya membuat tautan lama tidak berlaku."
              : "Dipakai di URL & filter feed. Terisi otomatis dari nama."
          }
        />

        <Select
          label="Status"
          value={isActive ? "active" : "inactive"}
          onChange={(e) => setIsActive(e.target.value === "active")}
          options={[
            { value: "active", label: "Aktif" },
            { value: "inactive", label: "Nonaktif" },
          ]}
          hint="Kategori nonaktif tidak muncul di feed dan tidak bisa dipilih saat membuat postingan."
        />

        {error && (
          <p
            role="alert"
            className="rounded-control bg-danger-bg text-danger px-4 py-2.5 text-sm"
          >
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
