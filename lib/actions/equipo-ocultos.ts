"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { COOKIE_DE_OCULTOS, ocultosDe } from "@/lib/equipo-ocultos";

/**
 * Quita a alguien de la lista de Equipo, o lo devuelve. No borra la cuenta ni
 * cambia su acceso: es solo lo que ve quien lo pide.
 */
export async function ocultarDelEquipoAction(userId: string, ocultar: boolean) {
  const galletas = await cookies();
  const antes = ocultosDe(galletas.get(COOKIE_DE_OCULTOS)?.value).filter((id) => id !== userId);
  galletas.set(COOKIE_DE_OCULTOS, (ocultar ? [...antes, userId] : antes).join(","), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
  });
  revalidatePath("/equipo");
}
