import type { Turno } from "@/lib/asistente/memoria";
import { esMensaje } from "@/lib/asistente/memoria";

export type ChatGuardado = {
  id: string;
  titulo: string;
  turnos: Turno[];
  fijado: boolean;
  /** Fuera de la lista principal; se puede restaurar. */
  archivado?: boolean;
  /** Emoji, o URL de imagen/SVG. Sin esto, la carpeta por defecto. */
  icono?: string;
  actualizado: number;
};

function clave(businessId: string) {
  return `mezzi.asistente.chats.${businessId}`;
}

export function tituloDesdeTurnos(turnos: Turno[]): string {
  const primero = turnos.find((t) => esMensaje(t) && t.deLaPersona);
  if (!primero || !esMensaje(primero)) return "Chat sin titulo";
  const t = primero.texto.replace(/\s+/g, " ").trim();
  return t.length > 42 ? `${t.slice(0, 40)}…` : t;
}

export function leerChats(businessId: string): ChatGuardado[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(clave(businessId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatGuardado[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function guardarChats(businessId: string, chats: ChatGuardado[]) {
  localStorage.setItem(clave(businessId), JSON.stringify(chats.slice(0, 40)));
}

export function upsertChat(
  businessId: string,
  chat: Omit<ChatGuardado, "actualizado"> & { actualizado?: number },
): ChatGuardado[] {
  const actual: ChatGuardado = {
    ...chat,
    archivado: chat.archivado ?? false,
    actualizado: chat.actualizado ?? Date.now(),
  };
  const prev = leerChats(businessId).filter((c) => c.id !== actual.id);
  const next = [actual, ...prev].sort((a, b) => b.actualizado - a.actualizado);
  guardarChats(businessId, next);
  return next;
}

export function borrarChat(businessId: string, id: string): ChatGuardado[] {
  const next = leerChats(businessId).filter((c) => c.id !== id);
  guardarChats(businessId, next);
  return next;
}

export function archivarChat(
  businessId: string,
  id: string,
  archivado = true,
): ChatGuardado[] {
  const lista = leerChats(businessId);
  const target = lista.find((c) => c.id === id);
  if (!target) return lista;
  return upsertChat(businessId, {
    ...target,
    archivado,
    // Al archivar deja de estar fijado: no tiene sentido en las dos listas.
    fijado: archivado ? false : target.fijado,
  });
}
