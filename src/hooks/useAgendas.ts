"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { listAgendas } from "@/services/agendaService";
import { toCommunityAgenda } from "@/config/agendaConfig";

export const agendasKey = ["agendas"] as const;

/** Agenda rutin yang sudah dipublikasikan, siap ditampilkan. */
export function useCommunityAgendas() {
  const query = useQuery({
    queryKey: [...agendasKey, "published"],
    queryFn: ({ signal }) => listAgendas("published", signal),
    staleTime: 5 * 60_000,
  });

  const agendas = useMemo(() => (query.data ?? []).map(toCommunityAgenda), [query.data]);

  return {
    agendas,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}
