"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HelpCircle, Eye, Clock, Plus, Save, Trash2 } from "lucide-react";
import PageHeader from "@/components/admin/shared/PageHeader";
import StatsCard from "@/components/admin/shared/StatsCard";
import SaveFooter from "@/components/admin/shared/SaveFooter";
import { friendlyError } from "@/lib/http/friendlyError";
import {
  FAQ_RULES,
  createFaq,
  deleteFaq,
  listFaqs,
  updateFaq,
} from "@/services/faqService";
import type { Faq, FaqInput } from "@/types/faq.types";

const faqsKey = ["faqs", "admin"] as const;

/** Baris yang sedang diedit. `id` kosong = belum tersimpan di server. */
interface Row extends FaqInput {
  key: string;
  id?: string;
}

const toRow = (f: Faq): Row => ({
  key: f.id,
  id: f.id,
  question: f.question,
  answer: f.answer,
});

const clean = (r: Row): FaqInput => ({
  question: r.question.trim(),
  answer: r.answer.trim(),
});

type RowErrors = Partial<Record<keyof FaqInput, string>>;

function validate(r: Row): RowErrors {
  const e: RowErrors = {};
  const { question, answer } = clean(r);
  if (question.length < FAQ_RULES.questionMin) {
    e.question = `Pertanyaan minimal ${FAQ_RULES.questionMin} karakter.`;
  }
  if (answer.length < FAQ_RULES.answerMin) {
    e.answer = `Jawaban minimal ${FAQ_RULES.answerMin} karakter.`;
  }
  return e;
}

function formatUpdated(iso: string | null) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

const textareaClass = (invalid?: boolean) =>
  `w-full rounded-xl border bg-admin-bg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary ${
    invalid ? "border-red-400" : "border-admin-border"
  }`;

export default function FaqManagementPage() {
  const query = useQuery({
    queryKey: faqsKey,
    queryFn: ({ signal }) => listFaqs(signal),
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
          title="FAQ Management"
          subtitle="Configure questions and answers for the platform's help center."
        />
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
          {friendlyError(query.error, "FAQ gagal dimuat.")}
        </p>
      </div>
    );
  }

  return <FaqEditor initial={query.data.items} lastUpdated={query.data.lastUpdated} />;
}

/**
 * Tabel FAQ yang bisa diedit sekaligus lalu disimpan dengan satu tombol.
 * Backend hanya punya endpoint per item, jadi "Save Changes" mengirim
 * create/update/delete untuk tiap baris yang berubah. Bila sebagian gagal,
 * yang berhasil tetap tercatat dan sisanya bisa dicoba lagi.
 */
function FaqEditor({
  initial,
  lastUpdated: initialLastUpdated,
}: {
  initial: Faq[];
  lastUpdated: string | null;
}) {
  const [saved, setSaved] = useState<Row[]>(() => initial.map(toRow));
  const [rows, setRows] = useState<Row[]>(() => initial.map(toRow));
  const [lastUpdated, setLastUpdated] = useState(initialLastUpdated);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(
    null,
  );

  const savedById = new Map(saved.map((r) => [r.id, r]));
  const changedFields = (r: Row): Partial<FaqInput> | null => {
    const before = r.id ? savedById.get(r.id) : undefined;
    if (!before) return null;
    const next = clean(r);
    const prev = clean(before);
    return {
      ...(next.question !== prev.question && { question: next.question }),
      ...(next.answer !== prev.answer && { answer: next.answer }),
    };
  };

  const toCreate = rows.filter((r) => !r.id);
  const toUpdate = rows.filter((r) => Object.keys(changedFields(r) ?? {}).length > 0);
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
    let newest = lastUpdated;
    const touch = (f: Faq) => {
      if (!newest || f.updatedAt > newest) newest = f.updatedAt;
    };
    const label = (r: Row) => `"${r.question.trim().slice(0, 40) || "Tanpa pertanyaan"}"`;

    await Promise.all([
      ...toDelete.map(async (r) => {
        try {
          await deleteFaq(r.id!);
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
          const created = await createFaq(clean(r));
          touch(created);
          nextSaved.push(toRow(created));
          nextRows[nextRows.findIndex((x) => x.key === r.key)] = {
            ...toRow(created),
            key: r.key,
          };
        } catch (err) {
          failures.push(`tambah ${label(r)}: ${friendlyError(err)}`);
        }
      }),
      ...toUpdate.map(async (r) => {
        try {
          const updated = await updateFaq(r.id!, changedFields(r)!);
          touch(updated);
          nextSaved[nextSaved.findIndex((s) => s.id === r.id)] = toRow(updated);
          nextRows[nextRows.findIndex((x) => x.key === r.key)] = {
            ...toRow(updated),
            key: r.key,
          };
        } catch (err) {
          failures.push(`ubah ${label(r)}: ${friendlyError(err)}`);
        }
      }),
    ]);

    setSaved(nextSaved);
    setRows(nextRows);
    setLastUpdated(newest);
    setSaving(false);
    setShowErrors(false);
    setMessage(
      failures.length
        ? { tone: "error", text: `Sebagian gagal disimpan — ${failures.join("; ")}` }
        : { tone: "ok", text: "Perubahan tersimpan." },
    );
  };

  const handleAdd = () => {
    setMessage(null);
    setRows([...rows, { key: `new-${Date.now()}`, question: "", answer: "" }]);
  };

  const handleDelete = (key: string) => {
    setMessage(null);
    setRows(rows.filter((r) => r.key !== key));
  };

  const updateRow = (key: string, field: keyof FaqInput, value: string) => {
    setMessage(null);
    setRows(rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="FAQ Management"
        subtitle="Configure questions and answers for the platform's help center."
        actions={
          <>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || saving}
              className="flex items-center gap-2 rounded-xl border border-admin-border bg-white px-4 py-2.5 text-sm font-semibold text-sage-600 hover:bg-admin-bg disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              <Plus size={16} />
              Add New FAQ
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <StatsCard label="Total Questions" value={saved.length} icon={<HelpCircle size={24} />} />
        {/* Backend belum punya status draft: semua FAQ tersimpan langsung tayang. */}
        <StatsCard label="Live Content" value="Published" icon={<Eye size={24} />} />
        <StatsCard
          label="Last Updated"
          value={formatUpdated(lastUpdated)}
          icon={<Clock size={24} />}
        />
      </div>

      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={`rounded-2xl px-5 py-3 text-sm ${
            message.tone === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="overflow-hidden rounded-3xl border border-admin-border bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-admin-border bg-admin-bg">
              <th className="w-12 px-4 py-3 text-xs font-semibold uppercase text-muted">#</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-muted">Question</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-muted">Answer</th>
              <th className="w-16 px-4 py-3 text-xs font-semibold uppercase text-muted">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted">
                  Belum ada FAQ. Klik &ldquo;Add New FAQ&rdquo; untuk menambahkan.
                </td>
              </tr>
            )}
            {rows.map((faq, index) => {
              const errors = showErrors ? (errorsByKey.get(faq.key) ?? {}) : {};
              return (
                <tr key={faq.key} className="border-b border-admin-border align-top last:border-0">
                  <td className="px-4 py-4 text-muted">
                    {index + 1}
                    {!faq.id && <span className="mt-1 block text-[10px] font-semibold">Baru</span>}
                  </td>
                  <td className="px-4 py-4">
                    <textarea
                      value={faq.question}
                      onChange={(e) => updateRow(faq.key, "question", e.target.value)}
                      rows={2}
                      maxLength={FAQ_RULES.questionMax}
                      aria-label={`Pertanyaan ${index + 1}`}
                      aria-invalid={!!errors.question}
                      className={textareaClass(!!errors.question)}
                      placeholder="Enter question..."
                    />
                    {errors.question && (
                      <p className="mt-1 text-xs text-red-600">{errors.question}</p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <textarea
                      value={faq.answer}
                      onChange={(e) => updateRow(faq.key, "answer", e.target.value)}
                      rows={3}
                      maxLength={FAQ_RULES.answerMax}
                      aria-label={`Jawaban ${index + 1}`}
                      aria-invalid={!!errors.answer}
                      className={textareaClass(!!errors.answer)}
                      placeholder="Enter answer..."
                    />
                    {errors.answer && <p className="mt-1 text-xs text-red-600">{errors.answer}</p>}
                  </td>
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() => handleDelete(faq.key)}
                      disabled={saving}
                      aria-label={
                        faq.question ? `Hapus pertanyaan: ${faq.question}` : "Hapus pertanyaan"
                      }
                      className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <SaveFooter rightContent={`${rows.length} pertanyaan`} />
    </div>
  );
}
