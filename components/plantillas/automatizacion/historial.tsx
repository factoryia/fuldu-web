"use client";

import { useState } from "react";

import { emailDateTime } from "@/lib/format";
import {
  ALCANCE,
  ESTADO_DE_ENVIO,
  ESTADO_DE_EXCLUSION,
  ESTADO_DE_PERMISO,
  ESTADO_EN_META,
  MOTIVO,
  ORIGEN_DEL_CAMBIO,
  esPosibleBaja,
  esperaRevision,
  etiqueta,
} from "@/lib/automatizacion";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { RegistrarExclusion, ResolverExclusion, RevisarEnvio } from "./controles";
import type { AutomationSendRow, ContactExclusionRow, ContactPermissionRow } from "@/types";

type Pestana = "envios" | "permisos" | "bajas";

function cuando(iso: string | null | undefined) {
  return iso ? emailDateTime(iso) : "";
}

function varianteDeEnvio(estado: string): "success" | "warning" | "danger" | "neutral" {
  if (estado === "ACCEPTED") return "success";
  if (estado === "REJECTED") return "danger";
  if (estado === "AMBIGUOUS" || estado === "REVIEW") return "warning";
  return "neutral";
}

function plural(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** Las celdas de varias lineas se alinean arriba: si no, cada fila baila. */
const CELDA = "h-auto py-3 align-top";

/**
 * Lo que paso con cada contacto: envios, permisos y bajas. Solo lo ve quien
 * gestiona plantillas: lleva telefonos de clientes.
 *
 * Lo que espera a una persona -envios para revision y posibles bajas- se dice
 * arriba con un atajo, y cada lista puede quedarse solo con eso: entre cien
 * filas, las dos que piden algo se perdian.
 *
 * Cada lista llega por separado; null es que no se pudo cargar, que no es lo
 * mismo que estar vacia.
 */
export function Historial({
  businessId,
  envios,
  permisos,
  exclusiones,
  limite,
}: {
  businessId: string;
  envios: AutomationSendRow[] | null;
  permisos: ContactPermissionRow[] | null;
  exclusiones: ContactExclusionRow[] | null;
  /** Cuantas filas trae cada lista como mucho: se dice para que no se lea como el total. */
  limite: number;
}) {
  const [pestana, setPestana] = useState<Pestana>("envios");
  const [soloPendientes, setSoloPendientes] = useState(false);

  const porRevisar = envios?.filter(esperaRevision) ?? [];
  const posiblesBajas = exclusiones?.filter(esPosibleBaja) ?? [];

  // Cambiar de lista quita el filtro: llegar a otra pestana con media lista
  // escondida sin haberlo pedido confunde mas de lo que ahorra.
  const ir = (p: Pestana, pendientes = false) => {
    setPestana(p);
    setSoloPendientes(pendientes);
  };

  const pestanas: { id: Pestana; label: string }[] = [
    { id: "envios", label: envios ? `Envios (${envios.length})` : "Envios" },
    { id: "permisos", label: permisos ? `Permisos (${permisos.length})` : "Permisos" },
    { id: "bajas", label: exclusiones ? `Bajas (${exclusiones.length})` : "Bajas" },
  ];

  return (
    <section className="space-y-4" aria-labelledby="historial">
      <header className="max-w-2xl">
        {/* Oculto a la vista: repetiria la pestana activa justo encima. */}
        <h2 id="historial" className="sr-only">
          Historial de envios
        </h2>
        <p className="text-sm text-muted-foreground">
          Lo que paso con cada contacto del seguimiento automatico: los mensajes que se le enviaron, si acepto
          recibirlos y si pidio no recibir mas. Cada lista muestra los {limite} registros mas recientes.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          &quot;Enviado a Meta&quot; significa que Meta recibio el mensaje para entregarlo. Si llego al cliente se ve
          despues, debajo del estado.
        </p>
      </header>

      {(porRevisar.length > 0 || posiblesBajas.length > 0) && (
        <Alert variant="warning" title="Pendiente de revisar">
          <ul className="space-y-1">
            {porRevisar.length > 0 && (
              <li>
                {plural(
                  porRevisar.length,
                  "envio no salio y espera que alguien lo revise.",
                  "envios no salieron y esperan que alguien los revise.",
                )}{" "}
                <button type="button" className="font-medium underline underline-offset-2" onClick={() => ir("envios", true)}>
                  Ver {porRevisar.length === 1 ? "el envio" : "los envios"}
                </button>
              </li>
            )}
            {posiblesBajas.length > 0 && (
              <li>
                {plural(posiblesBajas.length, "posible baja", "posibles bajas")} por confirmar o descartar.{" "}
                <button type="button" className="font-medium underline underline-offset-2" onClick={() => ir("bajas", true)}>
                  Ver {posiblesBajas.length === 1 ? "la baja" : "las bajas"}
                </button>
              </li>
            )}
          </ul>
        </Alert>
      )}

      <Tabs tabs={pestanas} active={pestana} onChange={(id) => ir(id as Pestana)} />

      <div role="tabpanel" aria-label={pestanas.find((p) => p.id === pestana)?.label} className="space-y-3">
        {pestana === "envios" && (
          <Envios
            businessId={businessId}
            envios={envios}
            porRevisar={porRevisar}
            soloPendientes={soloPendientes}
            onFiltro={setSoloPendientes}
          />
        )}
        {pestana === "permisos" && <Permisos permisos={permisos} />}
        {pestana === "bajas" && (
          <Bajas
            businessId={businessId}
            exclusiones={exclusiones}
            posibles={posiblesBajas}
            soloPendientes={soloPendientes}
            onFiltro={setSoloPendientes}
          />
        )}
      </div>
    </section>
  );
}

// =================================================================== envios

function Envios({
  businessId,
  envios,
  porRevisar,
  soloPendientes,
  onFiltro,
}: {
  businessId: string;
  envios: AutomationSendRow[] | null;
  porRevisar: AutomationSendRow[];
  soloPendientes: boolean;
  onFiltro: (v: boolean) => void;
}) {
  if (envios === null) return <NoSeCargo que="los envios" />;
  if (envios.length === 0) {
    return <Vacio>Todavia no hay envios. Apareceran aqui cuando el seguimiento este encendido.</Vacio>;
  }
  const filas = soloPendientes ? porRevisar : envios;

  return (
    <>
      {porRevisar.length > 0 && (
        <FiltroPendientes activo={soloPendientes} onChange={onFiltro}>
          Solo los que esperan revision ({porRevisar.length})
        </FiltroPendientes>
      )}
      {filas.length === 0 ? (
        <Vacio>No hay envios esperando revision.</Vacio>
      ) : (
        <Marco>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Contacto</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Detalle</TableHeaderCell>
                <TableHeaderCell className="hidden sm:table-cell">Ultimo cambio</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filas.map((e) => {
                const meta = [
                  e.providerStatus && etiqueta(ESTADO_EN_META, e.providerStatus.toUpperCase()),
                  e.providerErrorCode && `codigo de error ${e.providerErrorCode}`,
                ]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <TableRow key={e.id}>
                    <TableCell className={CELDA}>
                      <span className="block font-mono text-xs">{e.contactRef}</span>
                      <span className="block text-xs text-muted-foreground">
                        {e.stage === 1 ? "Primer mensaje" : "Segundo mensaje"}
                      </span>
                      <span className="block text-xs text-muted-foreground sm:hidden">{cuando(e.updatedAt)}</span>
                    </TableCell>
                    <TableCell className={CELDA}>
                      <Badge variant={varianteDeEnvio(e.status)}>{etiqueta(ESTADO_DE_ENVIO, e.status)}</Badge>
                      {(meta || e.messageSaved === false) && (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {meta}
                          {e.messageSaved === false && `${meta ? " " : ""}(no aparece en la conversacion)`}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className={`${CELDA} text-xs`}>
                      {etiqueta(MOTIVO, e.reason)}
                      {/* El motivo solo dice la regla; el detalle dice con que dato (que cita, que permiso). */}
                      {e.detail && (e.status === "REVIEW" || e.status === "SKIPPED") && (
                        <span className="block text-muted-foreground">{e.detail}</span>
                      )}
                      {e.exclusionId && e.status === "ACCEPTED" && (
                        <span className="block text-[var(--warning,#b45309)]">
                          Pidio no recibir mensajes cuando este ya se estaba enviando
                        </span>
                      )}
                      {e.reviewNote && <span className="block text-muted-foreground">Nota de revision: {e.reviewNote}</span>}
                      {esperaRevision(e) && (
                        <div className="mt-2">
                          <RevisarEnvio businessId={businessId} sendId={e.id} />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className={`${CELDA} hidden text-xs text-muted-foreground sm:table-cell`}>
                      {cuando(e.updatedAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Marco>
      )}
    </>
  );
}

// ================================================================= permisos

function Permisos({ permisos }: { permisos: ContactPermissionRow[] | null }) {
  if (permisos === null) return <NoSeCargo que="los permisos" />;
  if (permisos.length === 0) {
    return <Vacio>Todavia no se ha preguntado a nadie si quiere recibir el seguimiento.</Vacio>;
  }

  return (
    <Marco>
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Contacto</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
            <TableHeaderCell>Respuesta</TableHeaderCell>
            <TableHeaderCell>Motivo del cambio</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {permisos.map((p) => (
            <TableRow key={p.id}>
              <TableCell className={`${CELDA} font-mono text-xs`}>{p.contactRef}</TableCell>
              <TableCell className={CELDA}>
                <Badge variant={p.status === "GRANTED" ? "success" : "neutral"}>
                  {etiqueta(ESTADO_DE_PERMISO, p.status)}
                </Badge>
                {p.validUntil && (
                  <span className="mt-1 block text-xs text-muted-foreground">Vigente hasta {cuando(p.validUntil)}</span>
                )}
              </TableCell>
              <TableCell className={`${CELDA} text-xs text-muted-foreground`}>
                {p.answeredAt && <>Respondio el {cuando(p.answeredAt)}</>}
                {p.answeredProviderTs && <span className="block">Hora segun Meta: {cuando(p.answeredProviderTs)}</span>}
              </TableCell>
              <TableCell className={`${CELDA} text-xs text-muted-foreground`}>
                {[
                  p.revokedSource && etiqueta(ORIGEN_DEL_CAMBIO, p.revokedSource),
                  p.cancelSource && etiqueta(ORIGEN_DEL_CAMBIO, p.cancelSource),
                  p.reason,
                ]
                  .filter(Boolean)
                  .join(". ")}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Marco>
  );
}

// ==================================================================== bajas

function Bajas({
  businessId,
  exclusiones,
  posibles,
  soloPendientes,
  onFiltro,
}: {
  businessId: string;
  exclusiones: ContactExclusionRow[] | null;
  posibles: ContactExclusionRow[];
  soloPendientes: boolean;
  onFiltro: (v: boolean) => void;
}) {
  const filas = soloPendientes ? posibles : (exclusiones ?? []);

  return (
    <>
      <RegistrarExclusion businessId={businessId} />
      {exclusiones === null ? (
        <NoSeCargo que="las bajas" />
      ) : exclusiones.length === 0 ? (
        <Vacio>Nadie ha pedido dejar de recibir mensajes.</Vacio>
      ) : (
        <>
          {posibles.length > 0 && (
            <FiltroPendientes activo={soloPendientes} onChange={onFiltro}>
              Solo las posibles bajas por resolver ({posibles.length})
            </FiltroPendientes>
          )}
          {filas.length === 0 ? (
            <Vacio>No hay posibles bajas por resolver.</Vacio>
          ) : (
            <Marco>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Contacto</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    <TableHeaderCell>Lo que dijo o el motivo</TableHeaderCell>
                    <TableHeaderCell>Acciones</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filas.map((x) => (
                    <TableRow key={x.id}>
                      <TableCell className={`${CELDA} font-mono text-xs`}>{x.contactRef}</TableCell>
                      <TableCell className={CELDA}>
                        <Badge variant={x.status === "SUSPECTED" ? "warning" : "neutral"}>
                          {ESTADO_DE_EXCLUSION[x.status] ?? x.status}
                        </Badge>
                        <span className="mt-1 block text-xs text-muted-foreground">{ALCANCE[x.scope] ?? x.scope}</span>
                      </TableCell>
                      <TableCell className={`${CELDA} max-w-xs text-xs text-muted-foreground`}>
                        <span className="line-clamp-3" title={x.evidence}>
                          {x.evidence}
                        </span>
                        {x.resolutionNote && <span className="block">Nota de quien la reviso: {x.resolutionNote}</span>}
                      </TableCell>
                      <TableCell className={CELDA}>
                        <ResolverExclusion businessId={businessId} exclusion={x} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Marco>
          )}
        </>
      )}
    </>
  );
}

// ================================================================== piezas

function Marco({ children }: { children: React.ReactNode }) {
  return <div className="overflow-hidden rounded-xl border border-border bg-card">{children}</div>;
}

function Vacio({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function NoSeCargo({ que }: { que: string }) {
  return (
    <Alert variant="error">
      No se pudieron cargar {que}. Recarga la pagina para intentarlo de nuevo; los registros no se pierden.
    </Alert>
  );
}

function FiltroPendientes({
  activo,
  onChange,
  children,
}: {
  activo: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={activo} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}
