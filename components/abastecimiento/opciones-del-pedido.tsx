"use client";

import { Input } from "@/components/ui/input";
import { CajaModal } from "@/components/ui/caja-modal";
import { SelectConBusqueda } from "@/components/ui/select-con-busqueda";
import { SelectNative } from "@/components/ui/select-native";
import type { MetodoDelSugerido, SedePos } from "@/types";

/** Con que se calcula lo sugerido; la semana anterior es la de Cristian (5 oct 2026). */
const METODOS: { id: MetodoDelSugerido; titulo: string; corto: string }[] = [
  {
    id: "semana-anterior",
    titulo: "Lo vendido la semana anterior",
    corto: "semana anterior",
  },
  {
    id: "anio-anterior",
    titulo: "Misma semana del año pasado",
    corto: "misma semana del año pasado",
  },
  { id: "promedio", titulo: "Promedio de 4 semanas", corto: "promedio de 4 semanas" },
];

/**
 * La sede, con que se calcula y el dia de pedido: casi nunca se cambian, asi
 * que van plegados y a la vista queda solo lo elegido (mockup 2 v2, 12 nov 2026).
 */
export function OpcionesDelPedido({
  sedes,
  sede,
  metodo,
  fecha,
  diaDelPedido,
  alCambiarSede,
  alCambiarMetodo,
  alCambiarFecha,
}: {
  sedes: SedePos[];
  sede: string;
  metodo: MetodoDelSugerido;
  /** El dia elegido a mano; vacio = el que propone el sistema. */
  fecha: string;
  /** El dia de pedido con el que se calculo, ya escrito ("domingo, 15 de nov"). */
  diaDelPedido: string | null;
  alCambiarSede: (v: string) => void;
  alCambiarMetodo: (v: MetodoDelSugerido) => void;
  alCambiarFecha: (v: string) => void;
}) {
  const nombre =
    sedes.find((s) => String(s.idalmacen) === sede)?.sede ?? sedes[0]?.sede;
  const elegido = [
    nombre,
    METODOS.find((m) => m.id === metodo)?.corto,
    diaDelPedido,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <CajaModal
      titulo="Opciones del pedido"
      resumen={<span className="text-sm text-muted-foreground">{elegido}</span>}
    >
      <div className="flex flex-wrap items-end gap-3">
        {sedes.length > 1 && (
          <label className="space-y-1">
            <span className="block text-xs text-muted-foreground">Sede</span>
            <SelectConBusqueda
              aria-label="Sede"
              className="sm:w-72"
              value={sede}
              opciones={sedes.map((s) => ({
                value: String(s.idalmacen),
                label: s.sede,
              }))}
              onChange={alCambiarSede}
            />
          </label>
        )}
        <label className="space-y-1">
          <span className="block text-xs text-muted-foreground">
            Calcular con
          </span>
          <SelectNative
            aria-label="Calcular con"
            className="w-64"
            value={metodo}
            onChange={(e) =>
              alCambiarMetodo(e.target.value as MetodoDelSugerido)
            }
          >
            {METODOS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.titulo}
              </option>
            ))}
          </SelectNative>
        </label>
        <label className="space-y-1">
          <span className="block text-xs text-muted-foreground">
            Día de pedido
          </span>
          <Input
            type="date"
            aria-label="Día de pedido"
            value={fecha}
            className="w-40"
            onChange={(e) => alCambiarFecha(e.target.value)}
          />
        </label>
      </div>
    </CajaModal>
  );
}
