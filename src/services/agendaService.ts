import { http, unwrapData } from "@/lib/http";
import type { Agenda, AgendaInput } from "@/types/agenda.types";

/** Batas dari `agendaSchema` backend. */
export const AGENDA_RULES = {
  titleMin: 3,
  titleMax: 200,
  locationMin: 2,
  locationMax: 200,
  descriptionMax: 1000,
  joinUrlMax: 500,
  timePattern: /^([01]\d|2[0-3]):[0-5]\d$/,
} as const;

/**
 * `GET /api/v1/agendas`. Publik hanya menerima yang `published`; pengelola
 * (permission agendas:*) boleh meminta `all` atau `draft`. Backend sudah
 * mengurutkan per hari lalu jam.
 */
export async function listAgendas(
  status: "published" | "draft" | "all" = "published",
  signal?: AbortSignal,
): Promise<Agenda[]> {
  const body = await http.get("/api/v1/agendas", {
    query: { status },
    // Token perlu agar backend menghormati status selain published.
    auth: status !== "published",
    signal,
  });
  return unwrapData<Agenda[]>(body) ?? [];
}

export async function createAgenda(input: AgendaInput): Promise<Agenda> {
  return unwrapData<Agenda>(await http.post("/api/v1/agendas", input, { auth: true }));
}

export async function updateAgenda(
  id: string,
  fields: Partial<AgendaInput>,
): Promise<Agenda> {
  return unwrapData<Agenda>(
    await http.patch(`/api/v1/agendas/${id}`, fields, { auth: true }),
  );
}

export async function deleteAgenda(id: string): Promise<void> {
  await http.del(`/api/v1/agendas/${id}`, { auth: true });
}
