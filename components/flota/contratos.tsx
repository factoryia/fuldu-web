"use client";

import { useMemo, useState, useTransition } from "react";
import { Bus, Pencil, Plus, Power } from "lucide-react";

import { saveContratoAction } from "@/lib/actions/flota";
import { confirmar } from "@/lib/confirmar";
import { ESTADO_CONTRATO, fechaCorta, TIPO_CONTRATO } from "@/lib/flota";
import { sinTildes } from "@/lib/sedes";
import { ContratoForm } from "@/components/flota/contrato-form";
import { ContratoVehiculos } from "@/components/flota/contrato-vehiculos";
import { ListaPaginada, TotalesDeFlota } from "@/components/flota/lista-paginada";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import type { ClienteDeTransporte, Contrato, Vehiculo } from "@/types";

/** Los contratos de transporte: con quien, que ruta, hasta cuando y con que vehiculos. */
export function ContratosDeFlota({
  businessId,
  contratos,
  clientes,
  vehiculos,
  puede,
}: {
  businessId: string;
  contratos: readonly Contrato[];
  clientes: readonly ClienteDeTransporte[];
  /** null si no tiene permiso de verlos: entonces solo sabe cuantos son. */
  vehiculos: readonly Vehiculo[] | null;
  puede: { crear: boolean; editar: boolean };
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [tipo, setTipo] = useState("");
  const [editando, setEditando] = useState<Contrato | "nuevo" | null>(null);
  const [conVehiculos, setConVehiculos] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const nombres = useMemo(() => new Map(clientes.map((c) => [c.id, c.nombre])), [clientes]);
  const cuantos = (...estados: Contrato["estado"][]) => contratos.filter((c) => estados.includes(c.estado)).length;
  const buscado = sinTildes(busqueda.trim());
  const encontrados = contratos.filter(
    (c) =>
      (!estado || c.estado === estado) &&
      (!tipo || c.tipo === tipo) &&
      sinTildes([c.numero, nombres.get(c.clienteId), c.origen, c.destino].filter(Boolean).join(" ")).includes(buscado),
  );
  // Del que se acaba de recargar, no el de cuando se abrio.
  const abierto = contratos.find((c) => c.id === conVehiculos);

  async function cambiarEstado(c: Contrato) {
    const activar = c.estado === "INACTIVO" || c.estado === "COMPLETADO";
    if (
      !activar &&
      !(await confirmar({
        titulo: `Desactivar el contrato ${c.numero}`,
        detalle: "Queda guardado con sus vehículos y se puede volver a activar.",
        accion: "Desactivar",
      }))
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const { id, ...datos } = c;
      const r = await saveContratoAction(businessId, id, { ...datos, estado: activar ? "ACTIVO" : "INACTIVO" });
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <section aria-label="Contratos">
      <TotalesDeFlota
        totales={[
          ["Total", contratos.length],
          ["Activos", cuantos("ACTIVO")],
          ["Vencidos o inactivos", cuantos("VENCIDO", "INACTIVO")],
        ]}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput
          className="min-w-0 sm:flex-1"
          aria-label="Buscar"
          placeholder="Buscar por número, cliente o ciudad"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <SelectNative aria-label="Estado" className="sm:w-40" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos</option>
          {Object.entries(ESTADO_CONTRATO).map(([valor, { label }]) => (
            <option key={valor} value={valor}>
              {label}
            </option>
          ))}
        </SelectNative>
        <SelectNative aria-label="Tipo" className="sm:w-48" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {Object.entries(TIPO_CONTRATO).map(([valor, label]) => (
            <option key={valor} value={valor}>
              {label}
            </option>
          ))}
        </SelectNative>
        {puede.crear && (
          <Button className="h-10" onClick={() => setEditando("nuevo")}>
            <Plus aria-hidden />
            Agregar contrato
          </Button>
        )}
      </div>
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}
      <ListaPaginada
        key={`${buscado}|${estado}|${tipo}`}
        filas={encontrados}
        columnas={["N.° contrato", "Cliente", "Tipo", "Origen → destino", "Vigencia", "Estado", "Vehículos"]}
        vacio={contratos.length ? "Nada coincide con la búsqueda." : "Todavía no hay contratos."}
        celdas={(c) => [
          <span key="n" className="whitespace-nowrap font-semibold tabular-nums">
            {c.numero}
          </span>,
          nombres.get(c.clienteId) ?? "—",
          TIPO_CONTRATO[c.tipo],
          `${c.origen} → ${c.destino}`,
          <span key="v" className="whitespace-nowrap tabular-nums">
            {fechaCorta(c.desde)} – {c.hasta ? fechaCorta(c.hasta) : "Sin fin"}
          </span>,
          <Badge key="e" variant={ESTADO_CONTRATO[c.estado].variant}>
            {ESTADO_CONTRATO[c.estado].label}
          </Badge>,
          vehiculos ? (
            <Button key="b" size="sm" variant="outline" aria-label={`Vehículos del contrato ${c.numero}`} onClick={() => setConVehiculos(c.id)}>
              <Bus aria-hidden />
              {c.vehiculos.length}
            </Button>
          ) : (
            c.vehiculos.length
          ),
        ]}
        acciones={
          puede.editar
            ? (c) => {
                const accion = c.estado === "INACTIVO" || c.estado === "COMPLETADO" ? "Activar" : "Desactivar";
                return (
                  <>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 text-muted-foreground"
                      aria-label={`Editar contrato ${c.numero}`}
                      onClick={() => setEditando(c)}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 text-muted-foreground"
                      title={accion}
                      aria-label={`${accion} contrato ${c.numero}`}
                      disabled={ocupado}
                      onClick={() => cambiarEstado(c)}
                    >
                      <Power aria-hidden />
                    </Button>
                  </>
                );
              }
            : undefined
        }
      />
      {editando && (
        <ContratoForm
          businessId={businessId}
          contrato={editando === "nuevo" ? null : editando}
          clientes={clientes}
          onCerrar={() => setEditando(null)}
        />
      )}
      {abierto && vehiculos && (
        <ContratoVehiculos
          businessId={businessId}
          contrato={abierto}
          vehiculos={vehiculos}
          puedeEditar={puede.editar}
          onCerrar={() => setConVehiculos(null)}
        />
      )}
    </section>
  );
}
