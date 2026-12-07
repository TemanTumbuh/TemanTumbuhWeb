"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ImageIcon, X } from "lucide-react";
import type { User } from "@/types/feed.types";
import type { Category } from "@/types/post.types";
import { FEED_CONFIG } from "@/config/feedConfig";
import UserAvatar from "@/components/UserAvatar";
import Button, { ButtonLink } from "@/components/ui/Button";
import { POST_IMAGE_RULES, type CreatePostInput } from "@/services/postService";
import { ApiError } from "@/lib/http";
import { useCreatePost } from "@/hooks/usePostActions";
import { friendlyError } from "@/lib/http/friendlyError";

interface PostInputProps {
  currentUser: User | null;
  isLoggedIn: boolean;
  categories: Category[];
  /** Kategori yang sedang difilter di feed — jadi pilihan awal. */
  defaultCategoryId: string | null;
}

interface Attachment {
  file: File;
  previewUrl: string;
}

const MAX_MB = POST_IMAGE_RULES.maxBytes / (1024 * 1024);

/** Cek file di sisi FE dengan aturan yang sama seperti backend. */
function validateFiles(current: number, files: File[]): { ok: File[]; error: string | null } {
  const room = POST_IMAGE_RULES.maxFiles - current;
  if (room <= 0) return { ok: [], error: `Maksimal ${POST_IMAGE_RULES.maxFiles} gambar.` };

  const ok: File[] = [];
  let error: string | null = null;
  for (const file of files) {
    if (!(POST_IMAGE_RULES.mimeTypes as readonly string[]).includes(file.type)) {
      error = "Format gambar harus JPG, PNG, GIF, atau WebP.";
    } else if (file.size > POST_IMAGE_RULES.maxBytes) {
      error = `Ukuran gambar maksimal ${MAX_MB} MB.`;
    } else if (ok.length >= room) {
      error = `Maksimal ${POST_IMAGE_RULES.maxFiles} gambar.`;
    } else {
      ok.push(file);
    }
  }
  return { ok, error };
}

/**
 * Backend menyimpan post dulu, baru memproses gambar — dan tidak membatalkan
 * post bila gambar gagal (gap N12). Jadi error server saat ada lampiran berarti
 * post kemungkinan SUDAH tersimpan tanpa gambar; beri tahu supaya user tidak
 * mengirim ulang dan membuat post dobel.
 */
function createErrorMessage(err: unknown, input: CreatePostInput | undefined): string {
  const hadImages = (input?.images?.length ?? 0) > 0;
  if (hadImages && err instanceof ApiError && err.status >= 500) {
    return "Gambar gagal diproses server. Postinganmu mungkin sudah tersimpan tanpa gambar — cek feed sebelum mencoba lagi.";
  }
  return friendlyError(err, "Postingan gagal dibagikan.");
}

export default function PostInput({
  currentUser,
  isLoggedIn,
  categories,
  defaultCategoryId,
}: PostInputProps) {
  const [content, setContent] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [categoryId, setCategoryId] = useState<string>(defaultCategoryId ?? "");
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const categorySelectId = useId();
  const createPost = useCreatePost();

  // Satu sumber batas panjang (audit C10). Aturan sisi FE saja — backend
  // tidak membatasi panjang `content`.
  const MAX_LENGTH = FEED_CONFIG.MAX_CONTENT_LENGTH;

  // Ikuti filter kategori feed selama user belum mulai menulis.
  const [lastDefault, setLastDefault] = useState(defaultCategoryId);
  if (defaultCategoryId !== lastDefault) {
    setLastDefault(defaultCategoryId);
    if (!content && attachments.length === 0) setCategoryId(defaultCategoryId ?? "");
  }

  // Bebaskan object URL preview saat komponen dilepas.
  const attachmentsRef = useRef(attachments);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(
    () => () => attachmentsRef.current.forEach((a) => URL.revokeObjectURL(a.previewUrl)),
    [],
  );

  const canSubmit = (content.trim() !== "" || attachments.length > 0) && !createPost.isPending;

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { ok, error } = validateFiles(attachments.length, Array.from(e.target.files ?? []));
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    createPost.mutate(
      {
        content,
        categoryId: categoryId || null,
        images: attachments.map((a) => a.file),
      },
      {
        onSuccess: () => {
          attachments.forEach((a) => URL.revokeObjectURL(a.previewUrl));
          setContent("");
          setAttachments([]);
          setFileError(null);
        },
      },
    );
  };

  if (!isLoggedIn) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="text-center">
          <p className="text-gray-700 mb-4 text-sm">
            Masuk untuk berbagi cerita dan pengalamanmu
          </p>
          <ButtonLink href="/login">Tumbuh Sekarang</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-gray-200 p-5 mb-6"
    >
      <div className="flex gap-4">
        {currentUser && (
          <UserAvatar src={currentUser.avatar} name={currentUser.name} size={48} />
        )}

        <div className="min-w-0 flex-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value.slice(0, MAX_LENGTH))}
            aria-label="Tulis postingan"
            placeholder="Apa yang sedang kamu alami hari ini?"
            className="w-full bg-transparent border-none outline-none text-gray-800 placeholder-gray-400 resize-none text-sm font-medium"
            rows={3}
            disabled={createPost.isPending}
          />

          {/* Preview gambar */}
          {attachments.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="Gambar terlampir">
              {attachments.map((a, i) => (
                <li key={a.previewUrl} className="relative h-20 w-20 overflow-hidden rounded-lg bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element -- blob: URL lokal, bukan untuk next/image */}
                  <img src={a.previewUrl} alt={`Lampiran ${i + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeAttachment(i)}
                    disabled={createPost.isPending}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/75"
                    aria-label={`Hapus lampiran ${i + 1}`}
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {(fileError || createPost.isError) && (
            <p role="alert" className="text-danger mt-2 text-xs">
              {fileError ?? createErrorMessage(createPost.error, createPost.variables)}
            </p>
          )}

          <div className="flex flex-wrap justify-between items-center gap-3 mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={POST_IMAGE_RULES.mimeTypes.join(",")}
                multiple
                onChange={handleFiles}
                className="hidden"
                tabIndex={-1}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={createPost.isPending || attachments.length >= POST_IMAGE_RULES.maxFiles}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-all disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
                aria-label={`Tambah gambar (maks ${POST_IMAGE_RULES.maxFiles}, ${MAX_MB} MB)`}
                title={`Tambah gambar (maks ${POST_IMAGE_RULES.maxFiles}, ${MAX_MB} MB)`}
              >
                <ImageIcon size={18} />
              </button>

              {categories.length > 0 && (
                <>
                  <label htmlFor={categorySelectId} className="sr-only">
                    Kategori
                  </label>
                  <select
                    id={categorySelectId}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    disabled={createPost.isPending}
                    className="max-w-[11rem] rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700 outline-none focus:border-brand-500"
                  >
                    <option value="">Tanpa kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500 tabular-nums">
                {content.length}/{MAX_LENGTH}
              </span>
              <Button type="submit" size="sm" disabled={!canSubmit} loading={createPost.isPending}>
                Berbagi
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
