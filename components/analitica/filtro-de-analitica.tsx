"use client";

import { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { SelectNative } from "@/components/ui/select-native";

/**
 * Un filtro de la analitica (agente, canal, motivo...) que vive en la URL,
 * como el periodo: se puede compartir y sobrevive a un refresco. Cambiarlo
 * vuelve a la primera pagina del listado.
 */
export function FiltroDeAnalitica({
  parametro,
  etiqueta,
  todos,
  opciones,
  base,
}: {
  /** El nombre en la URL ("agente", "canal"). */
  parametro: string;
  etiqueta: string;
  /** El texto de la opcion sin filtro ("Todos los agentes"). */
  todos: string;
  opciones: { id: string; nombre: string }[];
  base: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pendiente, empezar] = useTransition();
  const actual = params.get(parametro) ?? "";

  function elegir(valor: string) {
    const siguiente = new URLSearchParams(params.toString());
    if (valor) siguiente.set(parametro, valor);
    else siguiente.delete(parametro);
    siguiente.delete("page");
    empezar(() => router.push(`${base}?${siguiente}`, { scroll: false }));
  }

  return (
    <label className="flex min-w-44 flex-col gap-1 text-xs text-muted-foreground">
      {etiqueta}
      <SelectNative
        value={actual}
        disabled={pendiente}
        aria-busy={pendiente}
        onChange={(e) => elegir(e.target.value)}
        className="h-9 text-sm text-foreground"
      >
        <option value="">{todos}</option>
        {opciones.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nombre}
          </option>
        ))}
      </SelectNative>
    </label>
  );
}
