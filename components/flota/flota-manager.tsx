"use client";

import { useMemo, useState } from "react";
import { FileText, Pencil, Plus } from "lucide-react";

import { avisosPorDueno, ESTADO_CONDUCTOR, ESTADO_VEHICULO } from "@/lib/flota";
import { sinTildes } from "@/lib/sedes";
import { AvisoBadge } from "@/components/flota/aviso-badge";
import { DocumentosDeFicha } from "@/components/flota/documentos";
import { FichaForm } from "@/components/flota/ficha-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import type { AvisoDeFlota, Conductor, Vehiculo } from "@/types";

type Lista = { dueno: "VEHICULO"; fichas: Vehiculo[] } | { dueno: "CONDUCTOR"; fichas: Conductor[] };

interface Fila {
  id: string;
  nombre: string;
  detalle: string;
  estado: string;
  /** Retirado o inactivo: se conserva, pero no estorba en la lista. */
  fuera: boolean;
  buscable: string;
}

function filaDeVehiculo(v: Vehiculo): Fila {
  const detalle = [v.numeroInterno && `Interno ${v.numeroInterno}`, [v.marca, v.linea].filter(Boolean).join(" "), v.modelo, `${v.pasajeros} pasajeros`]
    .filter(Boolean)
    .join(" · ");
  return {
    id: v.id,
    nombre: v.placa,
    detalle,
    estado: ESTADO_VEHICULO[v.estado],
    fuera: v.estado === "RETIRADO",
    buscable: sinTildes(`${v.placa} ${detalle} ${v.propietario ?? ""}`),
  };
}

function filaDeConductor(c: Conductor): Fila {
  const nombre = `${c.nombres} ${c.apellidos}`;
  const detalle = [`${c.tipoDocumento} ${c.documento}`, c.telefono, c.ciudad].filter(Boolean).join(" · ");
  return {
    id: c.id,
    nombre,
    detalle,
    estado: ESTADO_CONDUCTOR[c.estado],
    fuera: c.estado === "INACTIVO",
    buscable: sinTildes(`${nombre} ${detalle}`),
  };
}

/** La lista de vehiculos o la de conductores: buscar, crear, editar y ver los documentos de cada uno. */
export function FlotaManager({
  businessId,
  lista,
  avisos,
  puedeCrear,
  puedeEditar,
  abrirId = null,
}: {
  businessId: string;
  lista: Lista;
  avisos: readonly AvisoDeFlota[];
  puedeCrear: boolean;
  puedeEditar: boolean;
  /** Llegando desde un vencimiento: abre de una los documentos de esa ficha. */
  abrirId?: string | null;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [verFuera, setVerFuera] = useState(false);
  const [documentosDe, setDocumentosDe] = useState<string | null>(abrirId);
  const [editando, setEditando] = useState<string | "nueva" | null>(null);

  const esVehiculo = lista.dueno === "VEHICULO";
  const filas = useMemo(
    () => (lista.dueno === "VEHICULO" ? lista.fichas.map(filaDeVehiculo) : lista.fichas.map(filaDeConductor)),
    [lista],
  );
  const porDueno = useMemo(() => avisosPorDueno(avisos), [avisos]);

  const buscado = sinTildes(busqueda.trim());
  const fuera = filas.filter((f) => f.fuera).length;
  // Buscando se mira todo: quien busca una placa retirada quiere encontrarla.
  const visibles = filas.filter((f) => (buscado ? f.buscable.includes(buscado) : verFuera || !f.fuera));
  const abierta = filas.find((f) => f.id === documentosDe);

  return (
    <section>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput
          className="min-w-0 sm:flex-1"
          aria-label="Buscar"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder={esVehiculo ? "Buscar placa, interno o marca" : "Buscar nombre, documento o teléfono"}
        />
        {puedeCrear && (
          <Button className="h-10" onClick={() => setEditando("nueva")}>
            <Plus aria-hidden />
            {esVehiculo ? "Nuevo vehículo" : "Nuevo conductor"}
          </Button>
        )}
      </div>

      {visibles.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          {buscado
            ? "Nada coincide con la búsqueda."
            : esVehiculo
              ? "Todavía no hay vehículos en servicio."
              : "Todavía no hay conductores activos."}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {visibles.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {f.nombre}
                  <Badge>{f.estado}</Badge>
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{f.detalle}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {porDueno.get(f.id)?.map((a) => <AvisoBadge key={a.documento} aviso={a} conDocumento />)}
              </div>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="ghost" aria-label={`Documentos de ${f.nombre}`} onClick={() => setDocumentosDe(f.id)}>
                  <FileText aria-hidden />
                  Documentos
                </Button>
                {puedeEditar && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-muted-foreground"
                    aria-label={`Editar ${f.nombre}`}
                    onClick={() => setEditando(f.id)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {fuera > 0 && !buscado && (
        <Button variant="ghost" size="sm" className="mt-3 text-muted-foreground" onClick={() => setVerFuera((v) => !v)}>
          {verFuera ? "Ocultar" : "Mostrar"} {esVehiculo ? "retirados" : "inactivos"} ({fuera})
        </Button>
      )}

      {editando && (
        <FichaForm
          businessId={businessId}
          dueno={lista.dueno}
          ficha={lista.fichas.find((f) => f.id === editando) ?? null}
          onCerrar={() => setEditando(null)}
          onGuardada={() => setEditando(null)}
        />
      )}
      {abierta && (
        <DocumentosDeFicha
          key={abierta.id}
          businessId={businessId}
          dueno={lista.dueno}
          id={abierta.id}
          nombre={abierta.nombre}
          avisos={porDueno.get(abierta.id) ?? []}
          puedeEditar={puedeEditar}
          onCerrar={() => setDocumentosDe(null)}
        />
      )}
    </section>
  );
}
