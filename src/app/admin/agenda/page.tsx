"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, MapPin, Plus, Save, Trash2 } from "lucide-react";
import PageHeader from "@/components/admin/shared/PageHeader";
import StatusBadge from "@/components/admin/shared/StatusBadge";
import SaveFooter from "@/components/admin/shared/SaveFooter";
import { friendlyError } from "@/lib/http/friendlyError";
import {
  AGENDA_RULES,
  createAgenda,
  deleteAgenda,
  listAgendas,
  updateAgenda,
} from "@/services/agendaService";
import { agendasKey } from "@/hooks/useAgendas";
import { AGENDA_DAY_LABEL } from "@/config/agendaConfig";
import { AGENDA_DAYS, type Agenda, type AgendaInput } from "@/types/agenda.types";

const adminAgendasKey = [...agendasKey, "admin"] as const;

/**
 * Baris yang sedang diedit. `id` kosong = belum tersimpan di server.
 * Field opsional disimpan sebagai string ("" = tidak diisi) supaya mudah diikat ke input.
 */
interface Row extends Omit<AgendaInput, "endTime" | "description" | "joinUrl"> {
  key: string;
  id?: string;
  endTime: string;
  description: string;
  joinUrl: string;
}

const FIELDS: (keyof AgendaInput)[] = [
  "title",
  "day",
  "time",
  "endTime",
  "location",
  "description",
  "joinUrl",
  "status",
];

const toRow = (a: Agenda): Row => ({
  key: a.id,
  id: a.id,
  title: a.title,
  day: a.day,
  time: a.time,
  endTime: a.endTime ?? "",
  location: a.location,
  description: a.description ?? "",
  joinUrl: a.joinUrl ?? "",
  status: a.status,
});

const toInput = (r: Row): AgendaInput => ({
  title: r.title.trim(),
  day: r.day,
  time: r.time,
  endTime: r.endTime || null,
  location: r.location.trim(),
  description: r.description.trim() || null,
  joinUrl: r.joinUrl.trim() || null,
  status: r.status,
});

type RowErrors = Partial<Record<"title" | "time" | "endTime" | "location" | "joinUrl", string>>;

function validate(r: Row): RowErrors {
  const e: RowErrors = {};
  if (r.title.trim().length < AGENDA_RULES.titleMin) {
    e.title = `Judul minimal ${AGENDA_RULES.titleMin} karakter.`;
  }
  if (!AGENDA_RULES.timePattern.test(r.time)) e.time = "Isi jam mulai.";
  if (r.endTime && AGENDA_RULES.timePattern.test(r.time) && r.endTime <= r.time) {
    e.endTime = "Jam selesai harus setelah jam mulai.";
  }
  const joinUrl = r.joinUrl.trim();
  if (joinUrl && !/^https?:\/\/\S+\.\S+/i.test(joinUrl)) {
    e.joinUrl = "Link harus diawali http:// atau https://.";
  }
  if (r.location.trim().length < AGENDA_RULES.locationMin) {
    e.location = `Lokasi minimal ${AGENDA_RULES.locationMin} karakter.`;
  }
  return e;
}

const inputClass = (invalid?: boolean) =>
  `w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary ${
    invalid ? "border-red-400" : "border-admin-border"
  }`;

export default function AgendaPage() {
  const query = useQuery({
    queryKey: adminAgendasKey,
    queryFn: ({ signal }) => listAgendas("all", signal),
    // Editor memegang salinan sendiri; jangan timpa saat jendela kembali fokus.
    refetchOnWindowFocus: false,
  });

  if (query.isPending) {
    return <div className="h-64 animate-pulse rounded-3xl bg-white" />;
  }

  if (query.isError) {
    return (
      <div className="space-y-8">
        <PageHeader
          title="Upcoming Agenda"
          subtitle="Manage weekly community sessions shown on the Jadwal Aktivitas page."
        />
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
          {friendlyError(query.error, "Agenda gagal dimuat.")}
        </p>
      </div>
    );
  }

  return <AgendaEditor initial={query.data} />;
}

/**
 * Daftar agenda yang bisa diedit sekaligus, lalu disimpan dengan satu tombol.
 * Backend hanya punya endpoint per item, jadi "Save Changes" mengirim
 * create/update/delete untuk tiap baris yang berubah. Bila sebagian gagal,
 * yang berhasil tetap tercatat dan sisanya bisa dicoba lagi.
 */
function AgendaEditor({ initial }: { initial: Agenda[] }) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState<Row[]>(() => initial.map(toRow));
  const [rows, setRows] = useState<Row[]>(() => initial.map(toRow));
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(
    null,
  );

  const savedById = new Map(saved.map((r) => [r.id, r]));
  const changedFields = (r: Row) => {
    const before = r.id ? savedById.get(r.id) : undefined;
    if (!before) return null;
    const next = toInput(r);
    const prev = toInput(before);
    const diff: Partial<AgendaInput> = {};
    for (const f of FIELDS)
      if (next[f] !== prev[f]) Object.assign(diff, { [f]: next[f] });
    return diff;
  };

  const toCreate = rows.filter((r) => !r.id);
  const toUpdate = rows.filter((r) => {
    const diff = changedFields(r);
    return diff && Object.keys(diff).length > 0;
  });
  const toDelete = saved.filter((s) => !rows.some((r) => r.id === s.id));
  const isDirty = toCreate.length + toUpdate.length + toDelete.length > 0;

  const errorsByKey = new Map(rows.map((r) => [r.key, validate(r)]));
  const hasErrors = [...toCreate, ...toUpdate].some(
    (r) => Object.keys(errorsByKey.get(r.key) ?? {}).length > 0,
  );

  const handleSave = async () => {
    if (hasErrors) {
      setShowErrors(true);
      setMessage({ tone: "error", text: "Lengkapi kolom yang ditandai merah dulu." });
      return;
    }

    setSaving(true);
    setMessage(null);

    const failures: string[] = [];
    const nextSaved = [...saved];
    const nextRows = [...rows];

    const label = (r: Row) => `"${r.title.trim() || "Tanpa judul"}"`;

    await Promise.all([
      ...toDelete.map(async (r) => {
        try {
          await deleteAgenda(r.id!);
          nextSaved.splice(
            nextSaved.findIndex((s) => s.id === r.id),
            1,
          );
        } catch (err) {
          failures.push(`hapus ${label(r)}: ${friendlyError(err)}`);
        }
      }),
      ...toCreate.map(async (r) => {
        try {
          const created = toRow(await createAgenda(toInput(r)));
          nextSaved.push(created);
          nextRows[nextRows.findIndex((x) => x.key === r.key)] = {
            ...created,
            key: r.key,
          };
        } catch (err) {
          failures.push(`tambah ${label(r)}: ${friendlyError(err)}`);
        }
      }),
      ...toUpdate.map(async (r) => {
        try {
          const updated = toRow(await updateAgenda(r.id!, changedFields(r)!));
          nextSaved[nextSaved.findIndex((s) => s.id === r.id)] = updated;
          nextRows[nextRows.findIndex((x) => x.key === r.key)] = {
            ...updated,
            key: r.key,
          };
        } catch (err) {
          failures.push(`ubah ${label(r)}: ${friendlyError(err)}`);
        }
      }),
    ]);

    setSaved(nextSaved);
    setRows(nextRows);
    setSaving(false);
    setShowErrors(false);
    setMessage(
      failures.length
        ? { tone: "error", text: `Sebagian gagal disimpan — ${failures.join("; ")}` }
        : { tone: "ok", text: "Perubahan tersimpan." },
    );
    // Halaman publik & sidebar feed ikut segar.
    queryClient.invalidateQueries({ queryKey: [...agendasKey, "published"] });
  };

  const handleAdd = () => {
    setMessage(null);
    setRows([
      ...rows,
      {
        key: `new-${Date.now()}`,
        title: "",
        day: "senin",
        time: "",
        endTime: "",
        location: "",
        description: "",
        joinUrl: "",
        status: "draft",
      },
    ]);
  };

  const handleDelete = (key: string) => {
    setMessage(null);
    setRows(rows.filter((r) => r.key !== key));
  };

  const updateRow = <K extends keyof Row>(
    key: string,
    field: K,
    value: Row[K],
  ) => {
    setMessage(null);
    setRows(rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Upcoming Agenda"
        subtitle="Manage weekly community sessions shown on the Jadwal Aktivitas page."
        actions={
          <>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || saving}
              className="border-admin-border text-sage-600 hover:bg-admin-bg flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={saving}
              className="bg-primary hover:bg-primary-hover flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Plus size={16} />
              Add Event
            </button>
          </>
        }
      />

      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={`rounded-2xl px-5 py-3 text-sm ${
            message.tone === "error"
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {message.text}
        </p>
      )}

      {rows.length === 0 && (
        <p className="border-admin-border text-muted rounded-3xl border border-dashed bg-white px-6 py-10 text-center text-sm">
          Belum ada agenda. Klik &ldquo;Add Event&rdquo; untuk menambahkan.
        </p>
      )}

      <div className="space-y-4">
        {rows.map((event) => {
          const errors = showErrors ? (errorsByKey.get(event.key) ?? {}) : {};
          const id = (f: string) => `agenda-${event.key}-${f}`;
          return (
            <div
              key={event.key}
              className="border-admin-border rounded-3xl border bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-brand-50 text-primary rounded-xl p-3">
                    <Calendar size={20} />
                  </div>
                  <StatusBadge status={event.status} />
                  {!event.id && (
                    <span className="text-muted text-xs font-semibold">
                      Belum tersimpan
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(event.key)}
                  disabled={saving}
                  aria-label={event.title ? `Hapus acara ${event.title}` : "Hapus acara"}
                  className="text-muted rounded-lg p-2 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor={id("title")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    Title
                  </label>
                  <input
                    id={id("title")}
                    type="text"
                    value={event.title}
                    maxLength={AGENDA_RULES.titleMax}
                    onChange={(e) => updateRow(event.key, "title", e.target.value)}
                    aria-invalid={!!errors.title}
                    className={inputClass(!!errors.title)}
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs text-red-600">{errors.title}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={id("day")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    Day
                  </label>
                  <select
                    id={id("day")}
                    value={event.day}
                    onChange={(e) =>
                      updateRow(event.key, "day", e.target.value as Row["day"])
                    }
                    className={inputClass()}
                  >
                    {AGENDA_DAYS.map((d) => (
                      <option key={d} value={d}>
                        Setiap {AGENDA_DAY_LABEL[d]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor={id("time")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    Start Time (WIB)
                  </label>
                  <input
                    id={id("time")}
                    type="time"
                    value={event.time}
                    onChange={(e) => updateRow(event.key, "time", e.target.value)}
                    aria-invalid={!!errors.time}
                    className={inputClass(!!errors.time)}
                  />
                  {errors.time && (
                    <p className="mt-1 text-xs text-red-600">{errors.time}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={id("endTime")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    End Time (WIB, optional)
                  </label>
                  <input
                    id={id("endTime")}
                    type="time"
                    value={event.endTime}
                    onChange={(e) => updateRow(event.key, "endTime", e.target.value)}
                    aria-invalid={!!errors.endTime}
                    className={inputClass(!!errors.endTime)}
                  />
                  {errors.endTime && (
                    <p className="mt-1 text-xs text-red-600">{errors.endTime}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={id("location")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    <MapPin size={12} className="mr-1 inline" />
                    Location
                  </label>
                  <input
                    id={id("location")}
                    type="text"
                    value={event.location}
                    maxLength={AGENDA_RULES.locationMax}
                    onChange={(e) => updateRow(event.key, "location", e.target.value)}
                    placeholder="mis. Discord"
                    aria-invalid={!!errors.location}
                    className={inputClass(!!errors.location)}
                  />
                  {errors.location && (
                    <p className="mt-1 text-xs text-red-600">{errors.location}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={id("joinUrl")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    Join Link (optional)
                  </label>
                  <input
                    id={id("joinUrl")}
                    type="url"
                    value={event.joinUrl}
                    maxLength={AGENDA_RULES.joinUrlMax}
                    onChange={(e) => updateRow(event.key, "joinUrl", e.target.value)}
                    placeholder="https://discord.gg/…"
                    aria-invalid={!!errors.joinUrl}
                    className={inputClass(!!errors.joinUrl)}
                  />
                  {errors.joinUrl && (
                    <p className="mt-1 text-xs text-red-600">{errors.joinUrl}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={id("status")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    Status
                  </label>
                  <select
                    id={id("status")}
                    value={event.status}
                    onChange={(e) =>
                      updateRow(event.key, "status", e.target.value as Row["status"])
                    }
                    className={inputClass()}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label
                    htmlFor={id("description")}
                    className="text-muted mb-1 block text-xs font-semibold"
                  >
                    Description (optional)
                  </label>
                  <textarea
                    id={id("description")}
                    rows={3}
                    value={event.description}
                    maxLength={AGENDA_RULES.descriptionMax}
                    onChange={(e) => updateRow(event.key, "description", e.target.value)}
                    className={`${inputClass()} resize-y`}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <SaveFooter message="Changes are not saved until you click the 'Save Changes' button. Only published sessions appear on the public schedule." />
    </div>
  );
}
