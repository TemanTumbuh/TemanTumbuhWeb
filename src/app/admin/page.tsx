"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Calendar, FileText, MessageCircle, UserPlus, Users, Zap } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import StatsCard from "@/components/admin/shared/StatsCard";
import ActivityCard from "@/components/admin/shared/ActivityCard";
import StatusBadge from "@/components/admin/shared/StatusBadge";
import PageHeader from "@/components/admin/shared/PageHeader";
import {
  AGENDA_DAY_LABEL,
  formatAgendaRange,
  sortByNextSession,
} from "@/config/agendaConfig";
import { agendasKey } from "@/hooks/useAgendas";
import { ApiError } from "@/lib/http";
import { friendlyError } from "@/lib/http/friendlyError";
import { formatDate, truncateText } from "@/lib/feedHelpers";
import type { UserDto } from "@/lib/normalize/user";
import { listUsers } from "@/services/adminUserService";
import { listAgendas } from "@/services/agendaService";
import { listPosts } from "@/services/postService";
import { getStatsOverview } from "@/services/statsService";
import type { Post } from "@/types/post.types";

const RECENT_LIMIT = 10;
const ACTIVITY_LIMIT = 6;
const NEW_MEMBER_LIMIT = 5;
const AGENDA_LIMIT = 3;

const joinedFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

interface Activity {
  id: string;
  type: "post" | "join";
  name: string;
  action: string;
  at: string;
}

const displayName = (user: UserDto) => user.full_name?.trim() || user.username;

/** Gabungan post terbaru dan member baru, terbaru di atas. */
function toActivities(posts: Post[], users: UserDto[]): Activity[] {
  const fromPosts = posts.map((post): Activity => {
    const text = post.content?.trim();
    return {
      id: `post-${post.id}`,
      type: "post",
      name: post.author?.username ?? "Akun terhapus",
      action: text ? `memposting "${truncateText(text, 60)}"` : "memposting gambar",
      at: post.createdAt,
    };
  });
  const fromUsers = users.map((user): Activity => ({
    id: `join-${user.id}`,
    type: "join",
    name: displayName(user),
    action: "bergabung ke komunitas",
    at: user.created_at,
  }));
  return [...fromPosts, ...fromUsers]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, ACTIVITY_LIMIT);
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const itemVariant = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

/** Status memuat / gagal / kosong untuk satu panel. */
function PanelState({
  isPending,
  error,
  isEmpty,
  emptyText,
  children,
}: {
  isPending: boolean;
  error: unknown;
  isEmpty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  if (isPending) {
    return (
      <div role="status" aria-label="Memuat" className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-admin-bg" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
        {friendlyError(error, "Data gagal dimuat.")}
      </p>
    );
  }
  if (isEmpty) return <p className="py-4 text-sm text-muted">{emptyText}</p>;
  return children;
}

export default function AdminDashboard() {
  // Tiap panel punya query sendiri: satu yang gagal tidak menjatuhkan yang lain.
  const stats = useQuery({
    queryKey: ["stats", "overview"],
    queryFn: ({ signal }) => getStatsOverview(signal),
  });
  const agendas = useQuery({
    queryKey: [...agendasKey, "published"],
    queryFn: ({ signal }) => listAgendas("published", signal),
  });
  const members = useQuery({
    // Prefix ["users","admin"] ikut di-refresh saat user diubah di Kelola Anggota.
    queryKey: ["users", "admin", "recent"],
    queryFn: ({ signal }) => listUsers({ page: 1, limit: RECENT_LIMIT, signal }),
  });
  const posts = useQuery({
    queryKey: ["posts", "recent"],
    queryFn: ({ signal }) => listPosts({ limit: RECENT_LIMIT, signal }),
    // Post dibuat/dihapus dari halaman lain; selalu ambil ulang saat dibuka.
    staleTime: 0,
  });

  const recentMembers = members.data?.users ?? [];
  const activities = toActivities(posts.data?.posts ?? [], recentMembers);
  const nextSessions = sortByNextSession(agendas.data ?? []).slice(0, AGENDA_LIMIT);

  const cardValue = (query: { isPending: boolean }, value: number | undefined) =>
    query.isPending ? "…" : (value?.toLocaleString("id-ID") ?? "—");
  const users = stats.data?.users;

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <motion.div variants={itemVariant}>
        <PageHeader
          title="Ringkasan Komunitas"
          subtitle="Selamat datang kembali. Ini kabar terbaru Teman Tumbuh."
        />
      </motion.div>

      {stats.isError && (
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
          {stats.error instanceof ApiError && stats.error.status === 403
            ? "Role kamu belum punya izin melihat statistik (stats:read)."
            : friendlyError(stats.error, "Statistik gagal dimuat.")}
        </p>
      )}

      <motion.div
        variants={staggerContainer}
        className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4"
      >
        <motion.div variants={itemVariant}>
          <StatsCard
            label="Anggota Aktif"
            value={cardValue(stats, users?.active)}
            change={users ? `dari ${users.total.toLocaleString("id-ID")} akun` : undefined}
            icon={<Users size={24} />}
          />
        </motion.div>

        <motion.div variants={itemVariant}>
          <StatsCard
            label="Total Postingan"
            value={cardValue(stats, stats.data?.posts)}
            icon={<FileText size={24} />}
            tone="blue"
          />
        </motion.div>

        <motion.div variants={itemVariant}>
          <StatsCard
            label="Total Komentar"
            value={cardValue(stats, stats.data?.comments)}
            icon={<MessageCircle size={24} />}
            tone="purple"
          />
        </motion.div>

        <motion.div variants={itemVariant}>
          <StatsCard
            label="Agenda Mingguan"
            value={cardValue(agendas, agendas.data?.length)}
            icon={<Calendar size={24} />}
            tone="amber"
          />
        </motion.div>
      </motion.div>

      <motion.div
        variants={staggerContainer}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        <motion.div
          variants={itemVariant}
          className="rounded-3xl border border-admin-border bg-white p-6 shadow-sm lg:col-span-2"
        >
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-heading">Aktivitas Feed Terbaru</h2>
            <Link href="/feed" className="text-sm font-semibold text-primary hover:underline">
              Lihat Feed
            </Link>
          </div>

          <PanelState
            isPending={posts.isPending || members.isPending}
            error={posts.error ?? members.error}
            isEmpty={activities.length === 0}
            emptyText="Belum ada aktivitas."
          >
            <div className="space-y-2">
              {activities.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  user={{ name: activity.name }}
                  action={activity.action}
                  timestamp={formatDate(activity.at)}
                  icon={activity.type === "post" ? <Zap size={16} /> : <UserPlus size={16} />}
                  type={activity.type}
                />
              ))}
            </div>
          </PanelState>
        </motion.div>

        <motion.div variants={itemVariant} className="space-y-6">
          <div className="rounded-3xl border border-admin-border bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-heading">Agenda Terdekat</h3>
              <Link href="/admin/agenda" className="text-xs font-semibold text-primary hover:underline">
                Kelola Semua
              </Link>
            </div>

            <PanelState
              isPending={agendas.isPending}
              error={agendas.error}
              isEmpty={nextSessions.length === 0}
              emptyText="Belum ada agenda yang dipublikasikan."
            >
              <div className="space-y-4">
                {nextSessions.map((item) => (
                  <div key={item.id} className="rounded-lg border border-brand-200 bg-brand-50 p-3">
                    <div className="flex items-center gap-3">
                      <p className="w-14 shrink-0 text-center text-sm font-bold text-primary">
                        {AGENDA_DAY_LABEL[item.day] ?? item.day}
                      </p>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold wrap-anywhere text-heading">{item.title}</p>
                        <p className="mt-1 text-xs wrap-anywhere text-muted">
                          {formatAgendaRange(item.time, item.endTime)} · {item.location}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </PanelState>
          </div>

          <div className="rounded-3xl border border-admin-border bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-heading">Anggota Terbaru</h3>
              <Link href="/admin/users" className="text-xs font-semibold text-primary hover:underline">
                Kelola Semua
              </Link>
            </div>

            <PanelState
              isPending={members.isPending}
              error={members.error}
              isEmpty={recentMembers.length === 0}
              emptyText="Belum ada anggota."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-admin-border text-xs uppercase text-muted">
                      <th className="pb-2 font-semibold">Anggota</th>
                      <th className="pb-2 font-semibold">Status</th>
                      <th className="pb-2 text-right font-semibold">Bergabung</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentMembers.slice(0, NEW_MEMBER_LIMIT).map((user) => (
                      <tr key={user.id} className="border-b border-admin-border last:border-0">
                        <td className="py-3 pr-2">
                          <div className="flex items-center gap-2">
                            <UserAvatar src={user.avatar_url} name={displayName(user)} size={32} />
                            <span className="font-semibold wrap-anywhere text-heading">
                              {displayName(user)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-2">
                          <StatusBadge
                            status={user.is_active ? "active" : "inactive"}
                            label={user.is_active ? "Aktif" : "Nonaktif"}
                          />
                        </td>
                        <td className="py-3 text-right text-xs text-muted">
                          {joinedFormat.format(new Date(user.created_at))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </PanelState>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
