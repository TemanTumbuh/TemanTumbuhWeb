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
  useReplies,
} from "@/hooks/usePostActions";
import { canModerate } from "@/lib/postPermissions";

interface CommentSectionProps {
  postId: string;
  currentUser: User | null;
}

/** Satu baris komentar/balasan: avatar, nama, waktu, hapus, isi, dan slot aksi. */
function CommentRow({
  comment,
  currentUser,
  avatarSize,
  onDelete,
  children,
}: {
  comment: PostComment;
  currentUser: User | null;
  avatarSize: number;
  onDelete: (comment: PostComment) => void;
  children?: React.ReactNode;
}) {
  const name = comment.author?.username ?? "Akun dihapus";
  const deletable = canModerate(currentUser, comment.author?.id, "comments:delete:any");
  return (
    <div className="flex gap-3">
      <UserAvatar src={comment.author?.avatarUrl} name={name} size={avatarSize} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-sm font-semibold text-gray-900">{name}</span>
          <time dateTime={comment.createdAt} className="shrink-0 text-xs text-gray-500">
            {formatDate(comment.createdAt)}
          </time>
          {deletable && (
            <button
              type="button"
              onClick={() => onDelete(comment)}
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
        {children}
      </div>
    </div>
  );
}

/** Form balasan + daftar balasan untuk satu komentar tingkat atas (N17). */
function CommentReplies({
  postId,
  parent,
  currentUser,
  showForm,
  onCloseForm,
  onDelete,
}: {
  postId: string;
  parent: PostComment;
  currentUser: User | null;
  showForm: boolean;
  onCloseForm: () => void;
  onDelete: (comment: PostComment) => void;
}) {
  const replies = useReplies(postId, parent.id, (parent.repliesCount ?? 0) > 0);
  const createReply = useCreateComment(postId, parent.id);
  const [content, setContent] = useState("");
  const items = useMemo(
    () => replies.data?.pages.flatMap((page) => page.comments) ?? [],
    [replies.data],
  );
  const parentName = parent.author?.username ?? "komentar ini";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text || createReply.isPending) return;
    createReply.mutate(text, {
      onSuccess: () => {
        setContent("");
        onCloseForm();
      },
    });
  };

  return (
    <div className="mt-3 space-y-3 border-l-2 border-gray-100 pl-3">
      {showForm && currentUser && (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <UserAvatar src={currentUser.avatar} name={currentUser.name} size={28} />
          <div className="min-w-0 flex-1">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
              aria-label={`Balas ${parentName}`}
              placeholder={`Balas ${parentName}…`}
              rows={2}
              autoFocus
              className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-brand-500"
            />
            <div className="mt-1.5 flex items-center justify-end gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={onCloseForm}>
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={!content.trim()} loading={createReply.isPending}>
                Balas
              </Button>
            </div>
            {createReply.isError && (
              <p role="alert" className="text-danger mt-1 text-xs">
                {friendlyError(createReply.error, "Balasan gagal dikirim.")}
              </p>
            )}
          </div>
        </form>
      )}

      {replies.isPending && (parent.repliesCount ?? 0) > 0 && (
        <p className="flex items-center gap-2 text-xs text-gray-500" aria-busy="true">
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          Memuat balasan…
        </p>
      )}

      {replies.isError && (
        <p role="alert" className="text-danger text-xs">
          {friendlyError(replies.error, "Balasan gagal dimuat.")}
        </p>
      )}

      {items.length > 0 && (
        <ul className="space-y-3">
          {items.map((reply) => (
            <li key={reply.id}>
              <CommentRow comment={reply} currentUser={currentUser} avatarSize={28} onDelete={onDelete} />
            </li>
          ))}
        </ul>
      )}

      {replies.hasNextPage && (
        <button
          type="button"
          onClick={() => replies.fetchNextPage()}
          disabled={replies.isFetchingNextPage}
          className="text-xs font-semibold text-brand-600 hover:underline disabled:opacity-60"
        >
          {replies.isFetchingNextPage ? "Memuat…" : "Lihat balasan sebelumnya"}
        </button>
      )}
    </div>
  );
}

export default function CommentSection({ postId, currentUser }: CommentSectionProps) {
  const comments = useComments(postId, true);
  const createComment = useCreateComment(postId);
  const deleteComment = useDeleteComment(postId);

  const [content, setContent] = useState("");
  const [pendingDelete, setPendingDelete] = useState<PostComment | null>(null);
  // Komentar yang balasannya sedang dibuka / yang sedang dibalas.
  const [openReplies, setOpenReplies] = useState<Set<string>>(() => new Set());
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const toggleReplies = (id: string) =>
    setOpenReplies((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
    deleteComment.mutate(pendingDelete, {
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
            // Server lama tidak mengirim repliesCount → balasan belum didukung.
            const supportsReplies = comment.repliesCount !== undefined;
            const replyCount = comment.repliesCount ?? 0;
            const isOpen = openReplies.has(comment.id);
            const isReplying = replyingTo === comment.id;
            return (
              <li key={comment.id}>
                <CommentRow
                  comment={comment}
                  currentUser={currentUser}
                  avatarSize={32}
                  onDelete={setPendingDelete}
                >
                  {supportsReplies && (
                    <div className="mt-1 flex items-center gap-4 text-xs font-semibold text-gray-500">
                      {currentUser && (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(isReplying ? null : comment.id);
                            if (!isOpen) toggleReplies(comment.id);
                          }}
                          className="hover:text-brand-600"
                        >
                          Balas
                        </button>
                      )}
                      {replyCount > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleReplies(comment.id)}
                          aria-expanded={isOpen}
                          className="hover:text-brand-600"
                        >
                          {isOpen ? "Sembunyikan balasan" : `Lihat ${replyCount} balasan`}
                        </button>
                      )}
                    </div>
                  )}
                  {supportsReplies && (isOpen || isReplying) && (
                    <CommentReplies
                      postId={postId}
                      parent={comment}
                      currentUser={currentUser}
                      showForm={isReplying}
                      onCloseForm={() => setReplyingTo(null)}
                      onDelete={setPendingDelete}
                    />
                  )}
                </CommentRow>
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
