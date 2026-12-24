"use client";

import { useRef, useState } from "react";

import { enviarPropuestaAction, proponerRespuestaAction, type Propuesta } from "@/lib/actions/propuestas";

/** El ir y venir de una propuesta: redactarla, corregirla y enviarla. */
export function usePropuesta(conversationId: string) {
  const [propuesta, setPropuesta] = useState<Propuesta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [estado, setEstado] = useState<"quieta" | "redactando" | "enviando">("quieta");
  // El estado llega un render tarde: sin esto, dos clics seguidos mandan dos mensajes.
  const ocupada = useRef(false);

  async function redactar() {
    if (ocupada.current) return;
    ocupada.current = true;
    setError(null);
    setEstado("redactando");
    try {
      const r = await proponerRespuestaAction(conversationId);
      if (r.propuesta) setPropuesta(r.propuesta);
      else setError(r.error);
    } catch {
      setError("No hay conexión. Intenta de nuevo.");
    } finally {
      ocupada.current = false;
      setEstado("quieta");
    }
  }

  async function enviar(): Promise<boolean> {
    if (ocupada.current || !propuesta) return false;
    ocupada.current = true;
    setError(null);
    setEstado("enviando");
    let salio = false;
    try {
      const r = await enviarPropuestaAction(conversationId, propuesta.texto, propuesta.hasta);
      salio = r.ok;
      if (!r.ok) setError(r.error);
    } catch {
      setError("No se pudo confirmar el envío. Abre el chat antes de intentarlo otra vez.");
    }
    ocupada.current = false;
    setEstado("quieta");
    if (salio) setPropuesta(null);
    return salio;
  }

  return {
    propuesta,
    error,
    estado,
    redactar,
    enviar,
    corregir: (texto: string) => setPropuesta((p) => (p ? { ...p, texto } : p)),
    descartar: () => {
      setPropuesta(null);
      setError(null);
    },
  };
}
