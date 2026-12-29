"use client";

import React from "react";
import { motion } from "framer-motion";

/** Warna kotak ikon, supaya tiap kartu mudah dibedakan. */
export type StatsTone = "green" | "blue" | "purple" | "amber";

const ICON_TONE: Record<StatsTone, string> = {
  green: "bg-brand-100 text-primary",
  blue: "bg-blue-100 text-info",
  purple: "bg-purple-100 text-purple-700",
  amber: "bg-amber-100 text-warning",
};

interface StatsCardProps {
  label: string;
  value: string | number;
  change?: string;
  icon?: React.ReactNode;
  tone?: StatsTone;
  changeColor?: "positive" | "negative" | "neutral";
  progress?: number;
}

export default function StatsCard({
  label,
  value,
  change,
  icon,
  tone = "green",
  changeColor = "neutral",
  progress,
}: StatsCardProps) {
  // `changeColor` menyatakan apakah perubahan itu KABAR BAIK atau buruk, bukan
  // arah angkanya — mis. tiket turun "-2%" tetap "positive".
  const getTrendColor = () => {
    if (changeColor === "positive") return "bg-green-50 text-green-600";
    if (changeColor === "negative") return "bg-red-50 text-red-600";
    return "bg-brand-50 text-primary";
  };

  const progressColor =
    changeColor === "negative"
      ? "bg-red-500"
      : changeColor === "positive"
        ? "bg-primary"
        : "bg-blue-400";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="h-full rounded-3xl border border-admin-border bg-white p-6 shadow-sm transition hover:shadow-md"
    >
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-sm font-medium text-muted">{label}</p>
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-3xl font-bold text-heading">{value}</h3>
            {change && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${getTrendColor()}`}>
                {change}
              </span>
            )}
          </div>
        </div>

        {icon && (
          <div aria-hidden="true" className={`shrink-0 rounded-xl p-3 ${ICON_TONE[tone]}`}>
            {icon}
          </div>
        )}
      </div>

      {progress !== undefined && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-admin-bg">
          <div
            className={`h-full rounded-full transition-all ${progressColor}`}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
    </motion.div>
  );
}
