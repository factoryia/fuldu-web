"use client";

import { useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";

import { deleteMensualAction, regenerarMensualAction } from "@/lib/actions/programacion";
import { confirmar } from "@/lib/confirmar";
import { masMeses } from "@/lib/flota";
import { horario, letrasDeDias, nombreDelMes, primeroDelMes } from "@/lib/programacion";
import { toast } from "@/lib/toast";
import { ListaPaginada } from "@/components/flota/lista-paginada";
import { cuantosServicios, MensualForm } from "@/components/flota/mensual-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SelectNative } from "@/components/ui/select-native";
import type { AsignacionMensual, OpcionesDeServicio } from "@/types";

/** Que vehiculo queda fijo en cada contrato, mes por mes. De aqui salen los servicios de cada dia. */
export function MensualesDeFlota({
  businessId,
  asignaciones,
  opciones,
  hoy,
  puede,
}: {
  businessId: string;
  asignaciones: readonly AsignacionMensual[];
  opciones: OpcionesDeServicio;
  hoy: string;
  puede: { crear: boolean; editar: boolean };
}) {
  const esteMes = primeroDelMes(hoy);
  const [mes, setMes] = useState(esteMes);
  const [contrato, setContrato] = useState("");
  const [editando, setEditando] = useState<AsignacionMensual | "nueva" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const contratos = new Map(opciones.contratos.map((c) => [c.id, c]));
  const placas = new Map(opciones.vehiculos.map((v) => [v.id, v.placa]));
  const conductores = new Map(opciones.conductores.map((c) => [c.id, c.nombre]));
  const delMes = asignaciones.filter((a) => a.mes === mes && (!contrato || a.contratoId === contrato));
  const nombre = (a: AsignacionMensual) => `${placas.get(a.vehiculoId) ?? "vehículo"} en ${contratos.get(a.contratoId)?.numero ?? "contrato"}`;

  function regenerar(a: AsignacionMensual) {
    setError(null);
    startTransition(async () => {
      const r = await regenerarMensualAction(businessId, a.id);
      if (!r.ok) return setError(r.message);
      const n = r.datos.servicios;
      toast(n > 0 ? `Se ${n === 1 ? "generó" : "generaron"} ${cuantosServicios(n)}.` : "No hubo servicios nuevos por generar.", n > 0 ? "success" : "info");
    });
  }

  async function quitar(a: AsignacionMensual) {
    if (
      !(await confirmar({
        titulo: `Quitar ${nombre(a)}`,
        detalle: "También se borran sus servicios de hoy en adelante que no han empezado. Los que ya se hicieron quedan.",
        accion: "Quitar asignación",
        peligro: true,
      }))
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const r = await deleteMensualAction(businessId, a.id);
      if (!r.ok) return setError(r.message);
      toast(r.datos.servicios > 0 ? `Asignación quitada, con ${cuantosServicios(r.datos.servicios)}.` : "Asignación quitada.");
    });
  }

  return (
    <section aria-label="Asignación mensual">
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex items-center gap-1">
          <Button size="icon" variant="outline" aria-label="Mes anterior" onClick={() => setMes(masMeses(mes, -1))}>
            <ChevronLeft aria-hidden />
          </Button>
          <h2 className="min-w-44 text-center text-sm font-semibold first-letter:uppercase" aria-live="polite">
            {nombreDelMes(mes)}
          </h2>
          <Button size="icon" variant="outline" aria-label="Mes siguiente" onClick={() => setMes(masMeses(mes, 1))}>
            <ChevronRight aria-hidden />
          </Button>
          {mes !== esteMes && (
            <Button variant="ghost" onClick={() => setMes(esteMes)}>
              Mes actual
            </Button>
          )}
        </div>
        <SelectNative aria-label="Contrato" className="min-w-0 lg:flex-1" value={contrato} onChange={(e) => setContrato(e.target.value)}>
          <option value="">Todos los contratos</option>
          {opciones.contratos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.numero} · {c.cliente}
            </option>
          ))}
        </SelectNative>
        {puede.crear && (
          <Button className="h-10" onClick={() => setEditando("nueva")}>
            <Plus aria-hidden />
            Asignar por el mes
          </Button>
        )}
      </div>
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}
      <ListaPaginada
        key={`${mes}|${contrato}`}
        filas={delMes}
        columnas={["Contrato", "Cliente", "Vehículo", "Conductor", "Días", "Horario", "Observaciones"]}
        vacio="No hay asignaciones en este mes."
        celdas={(a) => [
          <span key="n" className="whitespace-nowrap font-semibold tabular-nums">
            {contratos.get(a.contratoId)?.numero ?? "Inactivo"}
          </span>,
          contratos.get(a.contratoId)?.cliente ?? "—",
          placas.get(a.vehiculoId) ?? "No disponible",
          a.conductorId ? (conductores.get(a.conductorId) ?? "Inactivo") : <span className="text-muted-foreground">Día a día</span>,
          <span key="d" className="whitespace-nowrap" title={a.sinFestivos ? "Sin festivos" : "Incluye festivos"}>
            {letrasDeDias(a.dias)}
          </span>,
          <span key="h" className="whitespace-nowrap tabular-nums">
            {horario(a)}
          </span>,
          a.notas ?? "—",
        ]}
        acciones={
          puede.editar
            ? (a) => (
                <>
                  {a.mes >= esteMes && (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground"
                        title="Generar los servicios que falten"
                        aria-label={`Generar servicios de ${nombre(a)}`}
                        disabled={ocupado}
                        onClick={() => regenerar(a)}
                      >
                        <RefreshCw aria-hidden />
                      </Button>
                      <Button size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={`Editar ${nombre(a)}`} onClick={() => setEditando(a)}>
                        <Pencil aria-hidden />
                      </Button>
                    </>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-muted-foreground"
                    aria-label={`Quitar ${nombre(a)}`}
                    disabled={ocupado}
                    onClick={() => quitar(a)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </>
              )
            : undefined
        }
      />
      {editando && (
        <MensualForm
          businessId={businessId}
          asignacion={editando === "nueva" ? null : editando}
          opciones={opciones}
          mes={mes < esteMes ? esteMes : mes}
          hoy={hoy}
          onCerrar={() => setEditando(null)}
        />
      )}
    </section>
  );
}
