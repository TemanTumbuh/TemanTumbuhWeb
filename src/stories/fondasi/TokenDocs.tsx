/**
 * Komponen bantu untuk halaman dokumentasi Fondasi di Storybook.
 * Hanya dipakai di Storybook, tidak diimpor oleh app.
 */
import type { CSSProperties, ReactNode } from "react";

// ── Kontras WCAG ────────────────────────────────────────────────────────
function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const full = n.length === 3 ? [...n].map((c) => c + c).join("") : n;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

function Grade({ ratio }: { ratio: number }) {
  const label =
    ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA besar" : "Gagal";
  const ok = ratio >= 4.5;
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        padding: "1px 6px",
        borderRadius: 999,
        background: ok ? "#f0f8f2" : ratio >= 3 ? "#fff6e5" : "#fef3f2",
        color: ok ? "#267841" : ratio >= 3 ? "#b54708" : "#b42318",
      }}
    >
      {ratio.toFixed(1)} · {label}
    </span>
  );
}

// ── Swatch warna ────────────────────────────────────────────────────────
export interface Swatch {
  name: string;
  value: string;
  /** Nama class/variabel untuk dipakai developer. */
  token?: string;
  note?: string;
}

export function SwatchGrid({
  items,
  against = "#ffffff",
}: {
  items: Swatch[];
  against?: string;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
        gap: 16,
        margin: "16px 0 32px",
      }}
    >
      {items.map((s) => (
        <div
          key={s.name}
          style={{
            border: "1px solid #e8efe9",
            borderRadius: 16,
            overflow: "hidden",
            background: "#fff",
          }}
        >
          <div
            style={{ height: 72, background: s.value, borderBottom: "1px solid #e8efe9" }}
          />
          <div style={{ padding: "10px 12px", display: "grid", gap: 4 }}>
            <strong style={{ fontSize: 13, color: "#142018" }}>{s.name}</strong>
            <code style={{ fontSize: 12, color: "#556658" }}>{s.value}</code>
            {s.token && <code style={{ fontSize: 11, color: "#5f7163" }}>{s.token}</code>}
            <div>
              {/* Warna terang = latar: ukur kontras teks gelap di atasnya.
                  Warna gelap = teks: ukur kontrasnya di atas putih. */}
              <span style={{ fontSize: 11, color: "#5f7163", marginRight: 4 }}>
                {luminance(s.value) > 0.4
                  ? "teks gelap di atasnya"
                  : "sebagai teks di putih"}
              </span>
              <Grade
                ratio={contrast(s.value, luminance(s.value) > 0.4 ? "#142018" : against)}
              />
            </div>
            {s.note && <span style={{ fontSize: 11, color: "#b54708" }}>{s.note}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Perbandingan sebelum/sesudah ────────────────────────────────────────
export function Compare({
  title,
  before,
  after,
  bg = "#ffffff",
  children,
}: {
  title: string;
  before: string;
  after: string;
  bg?: string;
  children?: ReactNode;
}) {
  const box: CSSProperties = {
    flex: 1,
    minWidth: 220,
    padding: 16,
    borderRadius: 16,
    border: "1px solid #e8efe9",
    background: bg,
  };
  return (
    <div style={{ margin: "12px 0 24px" }}>
      <strong style={{ fontSize: 14, color: "#142018" }}>{title}</strong>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
        {[
          ["Sekarang", before],
          ["Usulan", after],
        ].map(([label, color]) => (
          <div key={label} style={box}>
            <div style={{ fontSize: 11, color: "#5f7163", marginBottom: 6 }}>
              {label} · <code>{color}</code> · <Grade ratio={contrast(color, bg)} />
            </div>
            <div style={{ color, fontSize: 15, lineHeight: 1.6 }}>
              {children ??
                "Ruang aman untuk bertumbuh bersama teman yang memahami perjalananmu."}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Baris contoh generik ────────────────────────────────────────────────
export function SpecRow({
  label,
  meta,
  children,
}: {
  label: string;
  meta?: string;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(120px, 180px) 1fr",
        gap: 16,
        alignItems: "center",
        padding: "14px 0",
        borderBottom: "1px solid #e8efe9",
      }}
    >
      <div>
        <strong style={{ fontSize: 13, color: "#142018" }}>{label}</strong>
        {meta && <div style={{ fontSize: 11, color: "#5f7163" }}>{meta}</div>}
      </div>
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}
