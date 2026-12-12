"use client";

import React, { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import { useCategories } from "@/hooks/useCategories";
import { useUpdatePost } from "@/hooks/usePostActions";
import { friendlyError } from "@/lib/http/friendlyError";
import { FEED_CONFIG } from "@/config/feedConfig";
import type { UpdatePostInput } from "@/services/postService";
import type { Post } from "@/types/post.types";

interface EditPostDialogProps {
  post: Post;
  onClose: () => void;
}

const FORM_ID = "edit-post-form";
const NO_CATEGORY = "";

/**
 * Ubah isi dan kategori postingan milik sendiri. Gambar belum bisa diubah
 * (backend hanya menerima teks & kategori).
 *
 * Komponen ini HANYA dirender saat terbuka, jadi isi form selalu segar dari
 * `post` tanpa sinkronisasi di useEffect.
 */
export default function EditPostDialog({ post, onClose }: EditPostDialogProps) {
  const { categories } = useCategories();
  const update = useUpdatePost(post);
  const [content, setContent] = useState(post.content ?? "");
  const [categoryId, setCategoryId] = useState(post.category?.id ?? NO_CATEGORY);

  const hasMedia = post.media.length > 0;
  const trimmed = content.trim();
  const emptyNotAllowed = !hasMedia && trimmed.length === 0;

  const changes: UpdatePostInput = {
    ...(trimmed !== (post.content ?? "").trim() && { content: trimmed }),
    ...(categoryId !== (post.category?.id ?? NO_CATEGORY) && {
      categoryId: categoryId || null,
    }),
  };
  const dirty = Object.keys(changes).length > 0;

  // Kategori post yang sudah dinonaktifkan tetap tampil sebagai pilihan.
  const options = [
    { value: NO_CATEGORY, label: "Tanpa kategori" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
    ...(post.category && !categories.some((c) => c.id === post.category!.id)
      ? [{ value: post.category.id, label: `${post.category.name} (nonaktif)` }]
      : []),
  ];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!dirty || emptyNotAllowed) return;
    update.mutate(changes, { onSuccess: onClose });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      dismissible={!update.isPending}
      title="Ubah Postingan"
      description={hasMedia ? "Gambar belum bisa diubah. Teks dan kategori bisa." : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={update.isPending}>
            Batal
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            loading={update.isPending}
            disabled={!dirty || emptyNotAllowed}
          >
            {update.isPending ? "Menyimpan…" : "Simpan"}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="grid gap-4" noValidate>
        <Textarea
          label="Isi postingan"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={5}
          maxLength={FEED_CONFIG.MAX_CONTENT_LENGTH}
          showCount
          error={emptyNotAllowed ? "Postingan tanpa gambar tidak boleh kosong." : undefined}
        />

        <Select
          label="Kategori"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={options}
        />

        {update.isError && (
          <p role="alert" className="rounded-control bg-danger-bg text-danger px-4 py-2.5 text-sm">
            {friendlyError(update.error, "Postingan gagal disimpan.")}
          </p>
        )}
      </form>
    </Dialog>
  );
}
