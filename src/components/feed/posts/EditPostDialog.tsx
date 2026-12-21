"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImageIcon, X } from "lucide-react";
import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import { useCategories } from "@/hooks/useCategories";
import { useUpdatePost } from "@/hooks/usePostActions";
import { friendlyError } from "@/lib/http/friendlyError";
import { FEED_CONFIG } from "@/config/feedConfig";
import {
  MediaEditUnsupportedError,
  POST_IMAGE_RULES,
  validatePostImages,
  type UpdatePostInput,
} from "@/services/postService";
import type { Post } from "@/types/post.types";

interface EditPostDialogProps {
  post: Post;
  onClose: () => void;
}

interface Attachment {
  file: File;
  previewUrl: string;
}

const FORM_ID = "edit-post-form";
const NO_CATEGORY = "";
const MAX_MB = POST_IMAGE_RULES.maxBytes / (1024 * 1024);

/**
 * Ubah isi, kategori, dan gambar postingan milik sendiri (G8). Gambar lama
 * bisa dibuang, gambar baru ditambahkan di akhir; total maksimal 3.
 *
 * Komponen ini HANYA dirender saat terbuka, jadi isi form selalu segar dari
 * `post` tanpa sinkronisasi di useEffect.
 */
export default function EditPostDialog({ post, onClose }: EditPostDialogProps) {
  const { categories } = useCategories();
  const update = useUpdatePost(post);
  const [content, setContent] = useState(post.content ?? "");
  const [categoryId, setCategoryId] = useState(post.category?.id ?? NO_CATEGORY);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Bebaskan object URL preview saat dialog ditutup.
  const attachmentsRef = useRef(attachments);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(
    () => () => attachmentsRef.current.forEach((a) => URL.revokeObjectURL(a.previewUrl)),
    [],
  );

  const keptMedia = [...post.media]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((m) => !removedIds.includes(m.id));
  const totalImages = keptMedia.length + attachments.length;
  const trimmed = content.trim();
  const emptyNotAllowed = totalImages === 0 && trimmed.length === 0;

  const changes: UpdatePostInput = {
    ...(trimmed !== (post.content ?? "").trim() && { content: trimmed }),
    ...(categoryId !== (post.category?.id ?? NO_CATEGORY) && {
      categoryId: categoryId || null,
    }),
    ...(removedIds.length > 0 && { removeMediaIds: removedIds }),
    ...(attachments.length > 0 && { images: attachments.map((a) => a.file) }),
  };
  const dirty = Object.keys(changes).length > 0;
  const busy = update.isPending;

  // Kategori post yang sudah dinonaktifkan tetap tampil sebagai pilihan.
  const options = [
    { value: NO_CATEGORY, label: "Tanpa kategori" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
    ...(post.category && !categories.some((c) => c.id === post.category!.id)
      ? [{ value: post.category.id, label: `${post.category.name} (nonaktif)` }]
      : []),
  ];

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { ok, error } = validatePostImages(totalImages, Array.from(e.target.files ?? []));
    setFileError(error);
    setAttachments((prev) => [
      ...prev,
      ...ok.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })),
    ]);
    // Reset supaya memilih file yang sama lagi tetap memicu onChange.
    e.target.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => {
      URL.revokeObjectURL(prev[index].previewUrl);
      return prev.filter((_, i) => i !== index);
    });
    setFileError(null);
  };

  const removeExisting = (id: string) => {
    setRemovedIds((prev) => [...prev, id]);
    setFileError(null);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!dirty || emptyNotAllowed || busy) return;
    update.mutate(changes, { onSuccess: onClose });
  };

  const thumbClass = "relative h-20 w-20 overflow-hidden rounded-lg bg-gray-100";
  const removeBtnClass =
    "absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/75 disabled:opacity-50";

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      dismissible={!busy}
      title="Ubah Postingan"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            loading={busy}
            disabled={!dirty || emptyNotAllowed}
          >
            {busy ? "Menyimpan…" : "Simpan"}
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
          error={emptyNotAllowed ? "Postingan harus punya teks atau minimal satu gambar." : undefined}
        />

        <div className="grid gap-2">
          <span className="text-sm font-medium text-gray-700">
            Gambar ({totalImages}/{POST_IMAGE_RULES.maxFiles})
          </span>
          <ul className="flex flex-wrap gap-2" aria-label="Gambar postingan">
            {keptMedia.map((m, i) => (
              <li key={m.id} className={thumbClass}>
                {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail kecil di dialog */}
                <img src={m.mediaUrl} alt={`Gambar ${i + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeExisting(m.id)}
                  disabled={busy}
                  className={removeBtnClass}
                  aria-label={`Hapus gambar ${i + 1}`}
                >
                  <X size={14} />
                </button>
              </li>
            ))}
            {attachments.map((a, i) => (
              <li key={a.previewUrl} className={thumbClass}>
                {/* eslint-disable-next-line @next/next/no-img-element -- blob: URL lokal, bukan untuk next/image */}
                <img src={a.previewUrl} alt={`Gambar baru ${i + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeAttachment(i)}
                  disabled={busy}
                  className={removeBtnClass}
                  aria-label={`Batalkan gambar baru ${i + 1}`}
                >
                  <X size={14} />
                </button>
              </li>
            ))}
            {totalImages < POST_IMAGE_RULES.maxFiles && (
              <li>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 text-xs text-gray-500 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={`Tambah gambar (maks ${POST_IMAGE_RULES.maxFiles}, ${MAX_MB} MB)`}
                  title={`Tambah gambar (maks ${POST_IMAGE_RULES.maxFiles}, ${MAX_MB} MB)`}
                >
                  <ImageIcon size={18} />
                  Tambah
                </button>
              </li>
            )}
          </ul>
          <input
            ref={fileInputRef}
            type="file"
            accept={POST_IMAGE_RULES.mimeTypes.join(",")}
            multiple
            onChange={handleFiles}
            className="hidden"
            tabIndex={-1}
          />
          {fileError && (
            <p role="alert" className="text-danger text-xs">
              {fileError}
            </p>
          )}
        </div>

        <Select
          label="Kategori"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={options}
        />

        {update.isError && (
          <p role="alert" className="rounded-control bg-danger-bg text-danger px-4 py-2.5 text-sm">
            {update.error instanceof MediaEditUnsupportedError
              ? update.error.message
              : friendlyError(update.error, "Postingan gagal disimpan.")}
          </p>
        )}
      </form>
    </Dialog>
  );
}
