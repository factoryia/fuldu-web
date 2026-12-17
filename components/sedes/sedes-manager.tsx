"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Bike,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";

import { deleteBranchAction } from "@/lib/actions/sedes";
import { agruparPorCiudad, coincideBusqueda, sinTildes, type CiudadConSedes } from "@/lib/sedes";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { SearchInput } from "@/components/ui/search-input";
import { SedeForm } from "@/components/sedes/sede-form";
import { ImportarSedes } from "@/components/sedes/importar-sedes";
import type { Branch } from "@/types";

/**
 * Barrios que se leen en la fila sin desplegarla. Tres caben en una linea
 * aun en el celular; el resto (Al Carbon tiene sedes con diez o mas) va en el
 * detalle.
 */
const BARRIOS_VISIBLES = 3;

type Abierto =
  | { que: "crear" }
  | { que: "editar"; sede: Branch }
  | { que: "borrar"; sede: Branch }
  | { que: "importar" }
  | null;

/**
 * Las sedes del negocio, agrupadas por ciudad (SED-09).
 *
 * Es una lista y no una grilla de tarjetas: con veinte o mas sedes, una fila
 * por sede -siempre de la misma altura- se recorre de un vistazo, y lo largo
 * (todos los barrios, telefono, la nota completa) se ve al desplegarla.
 *
 * El orden es el mismo con que el agente las cuenta: ciudades por nombre y,
 * dentro, la principal primero. Buscar y filtrar pasa aqui, en el cliente:
 * un negocio tiene decenas de sedes, no miles, y asi la busqueda responde
 * mientras se escribe.
 */
export function SedesManager({
  businessId,
  sedes,
  puedeEditar,
  puedeCrear = puedeEditar,
  puedeBorrar = puedeEditar,
  puedeImportar = puedeCrear,
}: {
  businessId: string;
  sedes: Branch[];
  /** PUT_SEDES: editar una sede. Las demas van cada una por su permiso (permisos v2). */
  puedeEditar: boolean;
  /** POST_SEDES. Sin pasarlo, lo mismo que puedeEditar. */
  puedeCrear?: boolean;
  /** DELETE_SEDES. */
  puedeBorrar?: boolean;
  /** IMPORT_SEDES. */
  puedeImportar?: boolean;
}) {
  const puedeFila = { editar: puedeEditar, borrar: puedeBorrar };
  const [busqueda, setBusqueda] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [abierto, setAbierto] = useState<Abierto>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // Ciudades plegadas, por su nombre sin tildes. Arrancan todas abiertas.
  const [plegadas, setPlegadas] = useState<ReadonlySet<string>>(new Set());

  const todas = useMemo(() => agruparPorCiudad(sedes), [sedes]);

  const grupos = useMemo(() => {
    const filtradas = sedes.filter(
      (s) => (!ciudad || sinTildes(s.city) === sinTildes(ciudad)) && coincideBusqueda(s, busqueda),
    );
    return agruparPorCiudad(filtradas);
  }, [sedes, ciudad, busqueda]);

  const filtrado = Boolean(busqueda.trim() || ciudad);
  const visibles = grupos.reduce((n, g) => n + g.sedes.length, 0);
  // Mientras se busca no se esconde nada: lo encontrado tiene que verse.
  const estaAbierta = (g: CiudadConSedes) => filtrado || !plegadas.has(sinTildes(g.ciudad));
  const algunaAbierta = grupos.some(estaAbierta);

  const cerrar = () => setAbierto(null);
  const plegar = (g: CiudadConSedes) =>
    setPlegadas((antes) => {
      const despues = new Set(antes);
      const clave = sinTildes(g.ciudad);
      if (despues.has(clave)) despues.delete(clave);
      else despues.add(clave);
      return despues;
    });

  return (
    <section>
      {sedes.length > 0 && (
        <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center">
          <label htmlFor="sedes-buscar" className="sr-only">
            Buscar
          </label>
          <SearchInput
            id="sedes-buscar"
            className="min-w-0 md:flex-1"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar sede, dirección o barrio"
          />
          <div className="flex gap-2">
            <label htmlFor="sedes-ciudad" className="sr-only">
              Filtrar por ciudad
            </label>
            <div className="relative min-w-0 flex-1 md:w-48 md:flex-none">
              <select
                id="sedes-ciudad"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                className="admin-control h-10 w-full appearance-none pr-9"
              >
                <option value="">Todas las ciudades</option>
                {todas.map((g) => (
                  <option key={g.ciudad} value={g.ciudad}>
                    {g.ciudad} ({g.sedes.length})
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </div>
          {(puedeCrear || puedeImportar) && (
            <div className="flex gap-2">
              {puedeImportar && (
              <Button
                variant="outline"
                className="h-10 flex-1 md:flex-none"
                onClick={() => setAbierto({ que: "importar" })}
              >
                <Upload aria-hidden />
                Importar CSV
              </Button>
              )}
              {puedeCrear && (
              <Button className="h-10 flex-1 md:flex-none" onClick={() => setAbierto({ que: "crear" })}>
                <Plus aria-hidden />
                Nueva sede
              </Button>
              )}
            </div>
          )}
        </div>
      )}

      {aviso && (
        <div className="mb-4">
          <Alert variant="success">{aviso}</Alert>
        </div>
      )}

      {sedes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <p className="text-sm">Todavía no tienes sedes.</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Agrega tus locales con su dirección y los barrios que atiende. Así el agente le
            dice a cada cliente cuál le queda cerca.
          </p>
          {(puedeCrear || puedeImportar) && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {puedeCrear && (
                <Button size="sm" onClick={() => setAbierto({ que: "crear" })}>
                  <Plus aria-hidden />
                  Agregar la primera
                </Button>
              )}
              {puedeImportar && (
                <Button size="sm" variant="outline" onClick={() => setAbierto({ que: "importar" })}>
                  <Upload aria-hidden />
                  Importar desde Excel
                </Button>
              )}
            </div>
          )}
        </div>
      ) : grupos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <p className="text-sm">Ninguna sede coincide con la búsqueda.</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Prueba con otro barrio u otra ciudad.
          </p>
          {filtrado && (
            <div className="mt-3">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setBusqueda("");
                  setCiudad("");
                }}
              >
                Quitar filtros
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {filtrado
                ? `${visibles} de ${sedes.length} ${sedes.length === 1 ? "sede" : "sedes"}`
                : `${sedes.length} ${sedes.length === 1 ? "sede" : "sedes"} en ${todas.length} ${
                    todas.length === 1 ? "ciudad" : "ciudades"
                  }`}
            </p>
            {!filtrado && grupos.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() =>
                  setPlegadas(algunaAbierta ? new Set(grupos.map((g) => sinTildes(g.ciudad))) : new Set())
                }
              >
                {algunaAbierta ? "Plegar todas" : "Desplegar todas"}
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {grupos.map((g) => (
              <GrupoCiudad
                key={g.ciudad}
                grupo={g}
                abierta={estaAbierta(g)}
                plegable={!filtrado}
                onPlegar={() => plegar(g)}
                puede={puedeFila}
                onEditar={(s) => {
                  setAviso(null);
                  setAbierto({ que: "editar", sede: s });
                }}
                onBorrar={(s) => {
                  setAviso(null);
                  setAbierto({ que: "borrar", sede: s });
                }}
              />
            ))}
          </div>
        </>
      )}

      {abierto?.que === "crear" && (
        <Dialog title="Nueva sede" description="La ciudad y el nombre son obligatorios." onClose={cerrar} size="lg">
          <SedeForm businessId={businessId} sede={null} onCerrar={cerrar} />
        </Dialog>
      )}
      {abierto?.que === "editar" && (
        <Dialog title={`Editar ${abierto.sede.name}`} description={abierto.sede.city} onClose={cerrar} size="lg">
          <SedeForm businessId={businessId} sede={abierto.sede} onCerrar={cerrar} />
        </Dialog>
      )}
      {abierto?.que === "borrar" && (
        <BorrarSede businessId={businessId} sede={abierto.sede} onCerrar={cerrar} />
      )}
      {abierto?.que === "importar" && (
        <ImportarSedes
          businessId={businessId}
          onCerrar={cerrar}
          onImportadas={(r) => {
            cerrar();
            setAviso(avisoDeImportacion(r.created, r.updated));
          }}
        />
      )}
    </section>
  );
}

/** "Se crearon 3 sedes y se actualizaron 2." */
function avisoDeImportacion(creadas: number, actualizadas: number): string {
  const partes: string[] = [];
  if (creadas > 0) partes.push(creadas === 1 ? "se creó 1 sede" : `se crearon ${creadas} sedes`);
  if (actualizadas > 0) {
    partes.push(actualizadas === 1 ? "se actualizó 1" : `se actualizaron ${actualizadas}`);
  }
  if (partes.length === 0) return "Listo: no hubo cambios.";
  return `Listo: ${partes.join(" y ")}.`;
}

/**
 * Una ciudad: encabezado con el conteo que pliega y despliega, y debajo una
 * fila por sede.
 */
function GrupoCiudad({
  grupo,
  abierta,
  plegable,
  onPlegar,
  puede,
  onEditar,
  onBorrar,
}: {
  grupo: CiudadConSedes;
  abierta: boolean;
  plegable: boolean;
  onPlegar: () => void;
  puede: { editar: boolean; borrar: boolean };
  onEditar: (s: Branch) => void;
  onBorrar: (s: Branch) => void;
}) {
  const slug = sinTildes(grupo.ciudad).replace(/[^a-z0-9]+/g, "-");
  const idTitulo = `ciudad-${slug}`;
  const idLista = `ciudad-${slug}-sedes`;
  const n = grupo.sedes.length;
  const conDomicilio = grupo.sedes.filter((s) => s.delivers).length;

  return (
    <section
      aria-labelledby={idTitulo}
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      <h3 id={idTitulo}>
        <button
          type="button"
          aria-expanded={abierta}
          aria-controls={idLista}
          disabled={!plegable}
          onClick={onPlegar}
          className={cn(
            "flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left transition-colors enabled:hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)]",
            abierta && "rounded-b-none",
          )}
        >
          <ChevronRight
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              abierta && "rotate-90",
              !plegable && "opacity-40",
            )}
            aria-hidden
          />
          <span className="text-sm font-semibold">{grupo.ciudad}</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
            {n} {n === 1 ? "sede" : "sedes"}
          </span>
          {conDomicilio > 0 && (
            <span className="ml-auto hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
              <Bike className="size-3.5" aria-hidden />
              {conDomicilio === n ? "Todas con domicilio" : `${conDomicilio} con domicilio`}
            </span>
          )}
        </button>
      </h3>
      {abierta && (
        <ul id={idLista} className="divide-y divide-border border-t border-border">
          {grupo.sedes.map((s) => (
            <SedeFila
              key={s.id}
              sede={s}
              puede={puede}
              onEditar={() => onEditar(s)}
              onBorrar={() => onBorrar(s)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Una sede en una fila: nombre y marcas, direccion, los primeros barrios y la
 * nota para el agente en una linea. Al desplegarla se ve todo lo demas.
 */
function SedeFila({
  sede,
  puede,
  onEditar,
  onBorrar,
}: {
  sede: Branch;
  puede: { editar: boolean; borrar: boolean };
  onEditar: () => void;
  onBorrar: () => void;
}) {
  const [detalle, setDetalle] = useState(false);
  // El nombre puede repetirse en otra ciudad ("Centro"): la ciudad va en el
  // nombre accesible para que cada boton se distinga.
  const quien = `${sede.name} (${sede.city})`;
  const idDetalle = `sede-${sede.id}-detalle`;

  const barrios = sede.neighborhoods;
  const sobran = barrios.length - BARRIOS_VISIBLES;
  const hayMas = Boolean(
    sobran > 0 || sede.phone || sede.mapUrl || (sede.delivers && sede.deliveryUrl) || sede.notes,
  );

  return (
    <li className={cn(detalle && "bg-muted/30")}>
      <div className="flex items-start gap-2 px-4 py-3 sm:items-center">
        <div
          className={cn(
            "grid min-w-0 flex-1 gap-x-6 gap-y-1 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center",
            hayMas && "cursor-pointer",
          )}
          // Con el mouse, toda la fila despliega; con el teclado, el boton de
          // la flecha hace lo mismo.
          onClick={hayMas ? () => setDetalle((v) => !v) : undefined}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h4 className="text-sm font-medium">{sede.name}</h4>
              {sede.main && <Badge className="py-0">Principal</Badge>}
              {sede.delivers && (
                <Badge variant="success" className="gap-1 py-0">
                  <Bike className="size-3" aria-hidden />
                  Domicilios
                </Badge>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              {sede.address ? (
                <span className="truncate" title={sede.address}>
                  {sede.address}
                </span>
              ) : (
                <span className="italic text-subtle">Sin dirección</span>
              )}
            </p>
          </div>

          <div className="min-w-0 space-y-0.5 text-xs">
            {barrios.length > 0 ? (
              <p className="flex min-w-0 items-center gap-1.5">
                <span className="sr-only">Barrios que atiende:</span>
                <span className="truncate text-foreground/80">
                  {barrios.slice(0, BARRIOS_VISIBLES).join(" · ")}
                </span>
                {sobran > 0 && (
                  <button
                    type="button"
                    aria-expanded={detalle}
                    aria-controls={idDetalle}
                    aria-label={`Ver los ${barrios.length} barrios de ${quien}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetalle((v) => !v);
                    }}
                    className="shrink-0 rounded-full bg-muted px-1.5 py-px font-medium tabular-nums text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    +{sobran}
                  </button>
                )}
              </p>
            ) : (
              <p className="italic text-subtle">Sin barrios cargados</p>
            )}
            {sede.notes && (
              // Desplegada, la nota se lee completa aqui mismo y no se repite abajo.
              <p
                className={cn("text-muted-foreground", !detalle && "truncate")}
                title={detalle ? undefined : sede.notes}
              >
                <span className="font-medium text-foreground/80">Para el agente:</span> {sede.notes}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center">
          {(puede.editar || puede.borrar) && (
            <>
              {/* En el celular los dos iconos le quitan media fila al texto: van en un menu. */}
              <DropdownMenu
                className="sm:hidden"
                aria-label={`Acciones de ${quien}`}
                items={[
                  ...(puede.editar ? [{ label: "Editar", onClick: onEditar }] : []),
                  ...(puede.borrar ? [{ label: "Borrar", onClick: onBorrar, destructive: true }] : []),
                ]}
              />
              {puede.editar && (
              <Button
                variant="ghost"
                size="icon"
                className="hidden size-8 text-muted-foreground hover:text-foreground sm:inline-flex"
                aria-label={`Editar ${quien}`}
                title={`Editar ${quien}`}
                onClick={onEditar}
              >
                <Pencil aria-hidden />
              </Button>
              )}
              {puede.borrar && (
              <Button
                variant="ghost"
                size="icon"
                className="hidden size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
                aria-label={`Borrar ${quien}`}
                title={`Borrar ${quien}`}
                onClick={onBorrar}
              >
                <Trash2 aria-hidden />
              </Button>
              )}
            </>
          )}
          {hayMas ? (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              aria-expanded={detalle}
              aria-controls={idDetalle}
              aria-label={`${detalle ? "Ocultar" : "Ver"} detalle de ${quien}`}
              title={detalle ? "Ocultar detalle" : "Ver detalle"}
              onClick={() => setDetalle((v) => !v)}
            >
              <ChevronDown className={cn("transition-transform", detalle && "rotate-180")} aria-hidden />
            </Button>
          ) : (
            <span className="size-8" aria-hidden />
          )}
        </div>
      </div>

      {detalle && <DetalleSede id={idDetalle} sede={sede} />}
    </li>
  );
}

/** Lo que no cabe en la fila: todos los barrios y el contacto. */
function DetalleSede({ id, sede }: { id: string; sede: Branch }) {
  const hayContacto = Boolean(sede.phone || sede.mapUrl || (sede.delivers && sede.deliveryUrl));

  return (
    <div id={id} className="space-y-3 px-4 pb-4 text-xs empty:hidden">
      {sede.neighborhoods.length > 0 && (
        <div>
          <p className="mb-1.5 font-medium text-muted-foreground">
            Barrios que atiende ({sede.neighborhoods.length})
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {sede.neighborhoods.map((b) => (
              <li key={b} className="rounded-full border border-border bg-background px-2 py-0.5">
                {b}
              </li>
            ))}
          </ul>
        </div>
      )}

      {hayContacto && (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {sede.phone && (
            <a href={`tel:${sede.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 text-primary hover:underline">
              <Phone className="size-3.5" aria-hidden />
              {sede.phone}
            </a>
          )}
          {sede.mapUrl && (
            <a href={sede.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              <ExternalLink className="size-3.5" aria-hidden />
              Ver en el mapa
            </a>
          )}
          {sede.delivers && sede.deliveryUrl && (
            <a href={sede.deliveryUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              <Bike className="size-3.5" aria-hidden />
              Pedir a domicilio
            </a>
          )}
        </div>
      )}

    </div>
  );
}

function BorrarSede({
  businessId,
  sede,
  onCerrar,
}: {
  businessId: string;
  sede: Branch;
  onCerrar: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function borrar() {
    setError(null);
    startTransition(async () => {
      const r = await deleteBranchAction(businessId, sede.id);
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={`¿Borrar ${sede.name}?`}
      description={`El agente deja de ofrecer esta sede de ${sede.city}. No se puede deshacer.`}
      onClose={onCerrar}
    >
      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button variant="destructive" loading={pending} onClick={borrar}>
          Borrar sede
        </Button>
      </div>
    </Dialog>
  );
}
