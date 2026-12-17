"use client";

import { usePathname, useRouter } from "next/navigation";

import { Tabs } from "@/components/ui/tabs";

export type VistaDeLucia =
  | "sincronizacion"
  | "identificacion"
  | "conciliacion"
  | "duplicados"
  | "variantes"
  | "kits"
  | "historial";

const VISTAS: { id: VistaDeLucia; label: string }[] = [
  { id: "sincronizacion", label: "Sincronizacion" },
  { id: "identificacion", label: "Identificacion en Lucia" },
  { id: "conciliacion", label: "Pendientes de conciliacion" },
  { id: "duplicados", label: "Posibles duplicados" },
  { id: "variantes", label: "Variantes" },
  { id: "kits", label: "Kits y combos" },
  { id: "historial", label: "Historial" },
];

/**
 * Las vistas de Catalogo desde Lucia: sincronizar (subir la exportacion,
 * novedades, importaciones), identificacion (Fase 1), pendientes de
 * conciliacion, posibles duplicados (Fase 2), variantes (Fase 2B) e historial
 * de decisiones, uniones y variantes. La vista va en la URL para que el servidor cargue solo la
 * que se mira.
 */
export function VistasDeLucia({ activa }: { activa: VistaDeLucia }) {
  const router = useRouter();
  const ruta = usePathname();
  return (
    <Tabs
      className="overflow-x-auto"
      tabs={VISTAS}
      active={activa}
      onChange={(id) => router.push(id === "sincronizacion" ? ruta : `${ruta}?vista=${id}`)}
    />
  );
}
