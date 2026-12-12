"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Trash2 } from "lucide-react";
import type { User } from "@/types/feed.types";
import type { PostComment } from "@/types/post.types";
import UserAvatar from "@/components/UserAvatar";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/admin/shared/ConfirmDialog";
import { formatDate } from "@/lib/feedHelpers";
import { friendlyError } from "@/lib/http/friendlyError";
import { MAX_COMMENT_LENGTH } from "@/services/postService";
import {
  useComments,
  useCreateComment,
  useDeleteComment,
} from "@/hooks/usePostActions";
import { canModerate } from "@/lib/postPermissions";

interface CommentSectionProps {
  postId: string;
  currentUser: User | null;
}

export default function CommentSection({ postId, currentUser }: CommentSectionProps) {
  const comments = useComments(postId, true);
  const createComment = useCreateComment(postId);
  const deleteComment = useDeleteComment(postId);

  const [content, setContent] = useState("");
  const [pendingDelete, setPendingDelete] = useState<PostComment | null>(null);

  const items = useMemo(
    () => comments.data?.pages.flatMap((page) => page.comments) ?? [],
    [comments.data],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text || createComment.isPending) return;
    createComment.mutate(text, { onSuccess: () => setContent("") });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteComment.mutate(pendingDelete.id, {
      onSettled: () => setPendingDelete(null),
    });
  };

  return (
    <section
      id={`comments-${postId}`}
      aria-label="Komentar"
      className="border-t border-gray-100 bg-gray-50/60 px-5 py-4"
    >
      {currentUser ? (
        <form onSubmit={handleSubmit} className="mb-4 flex gap-3">
          <UserAvatar src={currentUser.avatar} name={currentUser.name} size={32} />
          <div className="min-w-0 flex-1">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
              aria-label="Tulis komentar"
              placeholder="Tulis komentar…"
              rows={2}
              className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-brand-500"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-xs text-gray-500 tabular-nums">
                {content.length}/{MAX_COMMENT_LENGTH}
              </span>
              <Button
                type="submit"
                size="sm"
                disabled={!content.trim()}
                loading={createComment.isPending}
              >
                Kirim
              </Button>
            </div>
            {createComment.isError && (
              <p role="alert" className="text-danger mt-1 text-xs">
                {friendlyError(createComment.error, "Komentar gagal dikirim.")}
              </p>
            )}
          </div>
        </form>
      ) : (
        <p className="mb-4 text-sm text-gray-600">
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Masuk
          </Link>{" "}
          untuk ikut berkomentar.
        </p>
      )}

      {comments.isPending && (
        <p className="flex items-center gap-2 text-sm text-gray-500" aria-busy="true">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          Memuat komentar…
        </p>
      )}

      {comments.isError && (
        <div role="alert" className="text-sm">
          <p className="text-danger">{friendlyError(comments.error, "Komentar gagal dimuat.")}</p>
          <button
            type="button"
            onClick={() => comments.refetch()}
            className="mt-1 font-semibold text-brand-600 hover:underline"
          >
            Coba lagi
          </button>
        </div>
      )}

      {comments.isSuccess && items.length === 0 && (
        <p className="text-sm text-gray-500">Belum ada komentar. Jadilah yang pertama.</p>
      )}

      {items.length > 0 && (
        <ul className="space-y-4">
          {items.map((comment) => {
            const name = comment.author?.username ?? "Akun dihapus";
            const deletable = canModerate(currentUser, comment.author?.id);
            return (
              <li key={comment.id} className="flex gap-3">
                <UserAvatar src={comment.author?.avatarUrl} name={name} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-sm font-semibold text-gray-900">{name}</span>
                    <time dateTime={comment.createdAt} className="shrink-0 text-xs text-gray-500">
                      {formatDate(comment.createdAt)}
                    </time>
                    {deletable && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(comment)}
                        className="ml-auto shrink-0 rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-danger"
                        aria-label="Hapus komentar"
                        title="Hapus komentar"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800">
                    {comment.content}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {comments.hasNextPage && (
        <button
          type="button"
          onClick={() => comments.fetchNextPage()}
          disabled={comments.isFetchingNextPage}
          className="mt-4 text-sm font-semibold text-brand-600 hover:underline disabled:opacity-60"
        >
          {comments.isFetchingNextPage ? "Memuat…" : "Lihat komentar sebelumnya"}
        </button>
      )}

      {deleteComment.isError && (
        <p role="alert" className="text-danger mt-3 text-xs">
          {friendlyError(deleteComment.error, "Komentar gagal dihapus.")}
        </p>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus komentar?"
        message="Komentar yang dihapus tidak bisa dikembalikan."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        loading={deleteComment.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
