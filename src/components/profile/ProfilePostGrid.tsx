"use client";

import Image from "next/image";
import { motion, type Variants } from "framer-motion";
import { Heart, MessageCircle, Sprout } from "lucide-react";
import type { Post } from "@/types/post.types";
import EmptyState from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/feedHelpers";
import { isAllowedImageSrc } from "@/lib/imageHosts";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const gridContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

const tile: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.45, ease: EASE_OUT },
  },
};

interface ProfilePostGridProps {
  posts: Post[];
  /** Teks kosong berbeda untuk profil sendiri dan profil orang lain. */
  isOwn?: boolean;
  /** Klik kotak postingan → buka pop-up detail. */
  onOpen?: (post: Post) => void;
}

/** Gambar pertama yang boleh dirender next/image, bila ada. */
function coverImage(post: Post): string | null {
  const image = [...post.media]
    .filter((m) => m.mediaType === "image" && isAllowedImageSrc(m.mediaUrl))
    .sort((a, b) => a.sortOrder - b.sortOrder)[0];
  return image?.mediaUrl ?? null;
}

export default function ProfilePostGrid({ posts, isOwn = true, onOpen }: ProfilePostGridProps) {
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<Sprout size={26} />}
        title="Belum ada postingan"
        description={
          isOwn
            ? "Cerita pertamamu akan tampil di sini. Mulai dari hal kecil yang kamu pelajari hari ini."
            : "Anggota ini belum membagikan cerita."
        }
      />
    );
  }

  return (
    // whileInView (bukan animate) supaya kartu di bawah lipatan layar baru
    // beranimasi saat benar-benar terlihat; yang sudah terlihat saat load
    // langsung jalan.
    <motion.ul
      variants={gridContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4"
    >
      {posts.map((post) => {
        const image = coverImage(post);
        const text = post.content ?? "";
        return (
        <motion.li key={post.id} variants={tile}>
          <article className="group border-sage-100 bg-sage-50 relative aspect-square overflow-hidden rounded-2xl border">
            {onOpen && (
              <button
                type="button"
                onClick={() => onOpen(post)}
                className="focus-visible:ring-brand-500 absolute inset-0 z-10 cursor-pointer rounded-2xl focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                aria-label={text ? `Buka postingan: ${text.slice(0, 60)}` : "Buka postingan"}
              />
            )}
            {image ? (
              <Image
                src={image}
                alt={text ? `Postingan: ${text.slice(0, 60)}` : "Postingan bergambar"}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 260px"
                className="object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full flex-col justify-between p-4">
                <p className="line-clamp-6 text-[0.8rem] leading-relaxed text-[#3d4f42]">
                  {text}
                </p>
                <span className="text-[0.65rem] font-semibold tracking-wide text-[#8aa08f] uppercase">
                  {formatDate(post.createdAt)}
                </span>
              </div>
            )}

            {/* Overlay statistik — muncul saat hover / fokus keyboard */}
            <div className="bg-brand-900/55 pointer-events-none absolute inset-0 flex items-center justify-center gap-6 opacity-0 transition duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <Heart size={17} className="fill-white" />
                {post.likesCount}
              </span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <MessageCircle size={17} className="fill-white" />
                {post.commentsCount}
              </span>
            </div>
          </article>
        </motion.li>
        );
      })}
    </motion.ul>
  );
}
