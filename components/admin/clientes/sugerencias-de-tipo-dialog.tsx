"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Sparkles } from "lucide-react";

import {
  aprobarSugerenciaAction,
  detalleDeSugerenciaAction,
  listarSugerenciasAction,
  rechazarSugerenciaAction,
} from "@/lib/actions/clientes";
import {
  contactoDeSugerencia,
  estadoDeSugerencia,
  ESTADOS_DE_SUGERENCIA,
  fechaDe,
} from "@/lib/admin/tipos-de-cliente";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type {
  CustomerType,
  CustomerTypeSuggestion,
  CustomerTypeSuggestionDetail,
  CustomerTypeSuggestionPage,
  EstadoDeSugerencia,
} from "@/types";

/** Que puede hacer quien mira: decidir (PUT_CLIENTES) y registrar al contacto (POST_CLIENTES). */
export type PermisosDeSugerencias = { decidir: boolean; registrar: boolean };

type Carga<T> = { cargando: true } | { error: string } | { valor: T };

function varianteDelEstado(s: Pick<CustomerTypeSuggestion, "status" | "obsolete">) {
  if (s.status === "PROPOSED") return s.obsolete ? "warning" : "neutral";
  if (s.status === "APPLIED") return "success";
  if (s.status === "REJECTED") return "danger";
  return "neutral";
}

/**
 * Una sugerencia: a quien, que tipo, por que y con que fragmento del chat, y
 * las acciones. Se usa en la lista de sugerencias y en la ficha del cliente.
 *
 * Aprobar es lo unico que cambia un tipo. Si el tipo exige una autorizacion
 * comercial, hay que marcar que un responsable la verifico (Mezzi no la
 * comprueba). Si el tipo da beneficios (promociones segmentadas), se dice
 * cuales antes de aprobar. Los botones se apagan mientras se decide, asi que
 * un doble clic no aprueba dos veces (y el servidor tampoco lo permitiria).
 */
export function DetalleDeSugerencia({
  businessId,
  sugerenciaId,
  permisos,
  onDecidida,
}: {
  businessId: string;
  sugerenciaId: string;
  permisos: PermisosDeSugerencias;
  /** Tras aprobar o rechazar (o si resulta que ya no valia): para recargar lo de alrededor. */
  onDecidida?: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const [detalle, setDetalle] = useState<Carga<CustomerTypeSuggestionDetail>>({ cargando: true });
  const [verificada, setVerificada] = useState(false);
  const [nombre, setNombre] = useState<string | null>(null);
  const [rechazando, setRechazando] = useState(false);
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [trabajando, startTrabajo] = useTransition();

  useEffect(() => {
    let vigente = true;
    void detalleDeSugerenciaAction(businessId, sugerenciaId).then((r) => {
      if (vigente) setDetalle(r.ok ? { valor: r.valor } : { error: r.mensaje });
    });
    return () => {
      vigente = false;
    };
  }, [businessId, sugerenciaId, version]);

  if ("cargando" in detalle) return <p className="text-sm text-muted-foreground">Cargando la sugerencia...</p>;
  if ("error" in detalle) return <Alert variant="error">{detalle.error}</Alert>;

  const { suggestion: s, benefits } = detalle.valor;
  const pendiente = s.status === "PROPOSED";
  const puedeAprobar =
    pendiente && !s.obsolete && permisos.decidir && (!s.registersCustomer || permisos.registrar);
  const nombreDelCliente = nombre ?? s.contactName ?? "";

  function recargar() {
    setDetalle({ cargando: true });
    setVersion((v) => v + 1);
    onDecidida?.();
    router.refresh();
  }

  function aprobar() {
    startTrabajo(async () => {
      const r = await aprobarSugerenciaAction(businessId, s.id, {
        verificacionConfirmada: verificada,
        nombreDelCliente: s.registersCustomer ? nombreDelCliente : null,
      });
      if (!r.ok) {
        setError(r.mensaje);
        // Si ya no valia, el servidor la retiro: se ve como quedo.
        recargar();
        return;
      }
      setError(null);
      toast(
        r.valor.customerCreated
          ? `Sugerencia aprobada: ${nombreDelCliente || "el contacto"} quedo registrado como ${s.suggestedType?.name}.`
          : `Sugerencia aprobada: ahora es ${s.suggestedType?.name}.`,
        "success",
      );
      recargar();
    });
  }

  function rechazar() {
    startTrabajo(async () => {
      const r = await rechazarSugerenciaAction(businessId, s.id, nota);
      if (!r.ok) {
        setError(r.mensaje);
        recargar();
        return;
      }
      setError(null);
      setRechazando(false);
      toast("Sugerencia rechazada. El tipo no cambio.", "success");
      recargar();
    });
  }

  return (
    <div className="space-y-3 text-sm">
      {error && <Alert variant="error">{error}</Alert>}

      <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1.5">
        <dt className="text-muted-foreground">Cliente</dt>
        <dd>
          {contactoDeSugerencia(s)}
          {s.registersCustomer && (
            <span className="block text-xs text-muted-foreground">
              Aun no esta registrado como cliente{pendiente ? ": se registra al aprobar." : "."}
            </span>
          )}
        </dd>
        <dt className="text-muted-foreground">Clasificacion sugerida</dt>
        <dd className="font-medium">{s.suggestedType?.name ?? "Tipo eliminado"}</dd>
        <dt className="text-muted-foreground">Tipo actual</dt>
        <dd>{s.currentType?.name ?? "Sin tipo"}</dd>
        <dt className="text-muted-foreground">Motivo</dt>
        <dd>{s.reason}</dd>
        <dt className="text-muted-foreground">Evidencia</dt>
        <dd>
          <blockquote className="border-l-2 border-border pl-2 italic text-muted-foreground">
            &ldquo;{s.evidence}&rdquo;
          </blockquote>
          {s.evidenceAt && <span className="text-xs text-muted-foreground">Mensaje del {fechaDe(s.evidenceAt)}</span>}
        </dd>
        <dt className="text-muted-foreground">Estado</dt>
        <dd>
          <Badge variant={varianteDelEstado(s)}>{estadoDeSugerencia(s)}</Badge>
          {s.decidedAt && (
            <span className="ml-2 text-xs text-muted-foreground">
              {fechaDe(s.decidedAt)}
              {s.decidedByName ? ` por ${s.decidedByName}` : ""}
            </span>
          )}
          {s.decisionNote && <span className="block text-xs text-muted-foreground">{s.decisionNote}</span>}
          {s.status === "APPLIED" && s.verificationConfirmed && (
            <span className="block text-xs text-muted-foreground">
              Quien aprobo confirmo que un responsable verifico la autorizacion comercial.
            </span>
          )}
        </dd>
      </dl>

      {pendiente && s.obsolete && (
        <Alert variant="warning" title="Esta sugerencia ya no se puede aprobar">
          {s.obsolete} Puedes rechazarla para que no quede pendiente.
        </Alert>
      )}

      {pendiente && !s.obsolete && benefits.length > 0 && (
        <Alert variant="warning" title="Este tipo da beneficios comerciales">
          Con este tipo, el cliente recibiria: {benefits.join(", ")}. Aprueba solo si su relacion comercial lo
          justifica.
        </Alert>
      )}

      {pendiente && !s.obsolete && s.requiresVerification && (
        <Alert variant="warning" title="Requiere verificacion comercial">
          Este tipo exige una autorizacion (o la sugerencia se apoya en lo que la persona dice de si misma). Mezzi no
          puede verificarla leyendo el chat.
          {permisos.decidir && (
            <label className="mt-2 flex cursor-pointer items-start gap-2 text-foreground">
              <input
                type="checkbox"
                checked={verificada}
                onChange={(e) => setVerificada(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span>Confirmo que un responsable verifico la autorizacion comercial de este cliente.</span>
            </label>
          )}
        </Alert>
      )}

      {pendiente && !s.obsolete && s.registersCustomer && permisos.decidir && (
        <div className="space-y-1.5">
          <label htmlFor={`${id}-nombre`} className="text-sm font-medium leading-none">
            Nombre con que se registra
          </label>
          <Input
            id={`${id}-nombre`}
            value={nombreDelCliente}
            maxLength={120}
            onChange={(e) => setNombre(e.target.value)}
            disabled={!permisos.registrar}
          />
          {!permisos.registrar && (
            <p className="text-xs text-muted-foreground">
              Para aprobarla hace falta poder crear clientes: aprobar registra al contacto.
            </p>
          )}
        </div>
      )}

      {pendiente && permisos.decidir && (
        <div className="space-y-2">
          {rechazando && (
            <div className="space-y-1.5">
              <label htmlFor={`${id}-nota`} className="text-sm font-medium leading-none">
                Por que la rechazas <span className="font-normal text-muted-foreground">(opcional)</span>
              </label>
              <Input id={`${id}-nota`} value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {rechazando ? (
              <>
                <Button type="button" variant="secondary" disabled={trabajando} onClick={() => setRechazando(false)}>
                  Cancelar
                </Button>
                <Button type="button" variant="outline" loading={trabajando} onClick={rechazar}>
                  Confirmar rechazo
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" disabled={trabajando} onClick={() => setRechazando(true)}>
                  Rechazar sugerencia
                </Button>
                {!s.obsolete && (
                  <Button
                    type="button"
                    loading={trabajando}
                    disabled={!puedeAprobar || (s.requiresVerification && !verificada) || !nombreDelCliente.trim()}
                    onClick={aprobar}
                  >
                    <ShieldCheck aria-hidden />
                    Aprobar clasificacion
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Tienda > Clientes > Sugerencias de clasificacion (V285).
 *
 * Lo que propuso la IA leyendo conversaciones de WhatsApp, con filtros por
 * estado y por tipo. Ninguna cambia nada hasta que alguien la apruebe.
 */
export function SugerenciasDeTipoDialog({
  businessId,
  tipos,
  permisos,
  onClose,
}: {
  businessId: string;
  tipos: CustomerType[];
  permisos: PermisosDeSugerencias;
  onClose: () => void;
}) {
  const [filtro, setFiltro] = useState<{ estado: EstadoDeSugerencia | "ALL"; tipoId: string; pagina: number }>({
    estado: "PROPOSED",
    tipoId: "",
    pagina: 1,
  });
  const [version, setVersion] = useState(0);
  const [lista, setLista] = useState<Carga<CustomerTypeSuggestionPage>>({ cargando: true });
  const [abierta, setAbierta] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    void listarSugerenciasAction(businessId, filtro).then((r) => {
      if (vigente) setLista(r.ok ? { valor: r.valor } : { error: r.mensaje });
    });
    return () => {
      vigente = false;
    };
  }, [businessId, filtro, version]);

  function filtrar(cambio: Partial<typeof filtro>) {
    setLista({ cargando: true });
    setFiltro((f) => ({ ...f, pagina: 1, ...cambio }));
  }

  const pagina = "valor" in lista ? lista.valor : null;
  const paginas = pagina ? Math.max(1, Math.ceil(pagina.total / pagina.size)) : 1;

  return (
    <Dialog
      title="Sugerencias de clasificacion"
      description="La IA propone un tipo de cliente cuando una conversacion de WhatsApp lo sostiene, segun el criterio de cada tipo en Sugerencia. Ninguna sugerencia cambia un tipo ni un precio hasta que alguien de tu equipo la aprueba."
      onClose={onClose}
      size="xl"
    >
      {abierta ? (
        <div className="space-y-3">
          <Button variant="ghost" size="sm" onClick={() => setAbierta(null)}>
            Volver a la lista
          </Button>
          <DetalleDeSugerencia
            businessId={businessId}
            sugerenciaId={abierta}
            permisos={permisos}
            onDecidida={() => setVersion((v) => v + 1)}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-xs text-muted-foreground">
              Estado
              <SelectNative
                aria-label="Estado"
                value={filtro.estado}
                onChange={(e) => filtrar({ estado: e.target.value as EstadoDeSugerencia | "ALL" })}
              >
                {ESTADOS_DE_SUGERENCIA.map((e) => (
                  <option key={e.valor} value={e.valor}>
                    {e.nombre}
                  </option>
                ))}
              </SelectNative>
            </label>
            <label className="space-y-1 text-xs text-muted-foreground">
              Tipo sugerido
              <SelectNative
                aria-label="Tipo sugerido"
                value={filtro.tipoId}
                onChange={(e) => filtrar({ tipoId: e.target.value })}
              >
                <option value="">Todos</option>
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </SelectNative>
            </label>
            {pagina && (
              <span className="ml-auto text-xs text-muted-foreground">
                {pagina.pending === 1 ? "1 pendiente" : `${pagina.pending} pendientes`}
              </span>
            )}
          </div>

          {pagina && pagina.enabled === false && (
            <Alert variant="info">
              La clasificacion inteligente no esta habilitada para tu negocio: no llegaran sugerencias nuevas. Las
              que ya hay puedes revisarlas, aprobarlas o rechazarlas.
            </Alert>
          )}

          {"cargando" in lista ? (
            <p className="text-sm text-muted-foreground">Cargando sugerencias...</p>
          ) : "error" in lista ? (
            <Alert variant="error">{lista.error}</Alert>
          ) : lista.valor.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
              {filtro.estado === "PROPOSED"
                ? "No hay sugerencias pendientes. Aparecen cuando un tipo esta en modo Sugerencia, tiene criterio y el clasificador esta habilitado para tu negocio."
                : "No hay sugerencias con estos filtros."}
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {lista.valor.items.map((s) => (
                <li key={s.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-3 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{contactoDeSugerencia(s)}</span>
                      <Badge>
                        <Sparkles className="size-3" aria-hidden />
                        {s.suggestedType?.name ?? "Tipo eliminado"}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Hoy: {s.registersCustomer ? "sin registrar" : (s.currentType?.name ?? "sin tipo")}
                      </span>
                      {s.requiresVerification && s.status === "PROPOSED" && (
                        <Badge variant="warning">Requiere verificacion</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{s.reason}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs tabular-nums text-muted-foreground">{fechaDe(s.createdAt)}</span>
                    <Badge variant={varianteDelEstado(s)}>{estadoDeSugerencia(s)}</Badge>
                    <Button variant="outline" size="sm" onClick={() => setAbierta(s.id)}>
                      {s.status === "PROPOSED" && permisos.decidir ? "Revisar" : "Ver"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {pagina && paginas > 1 && (
            <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
              <Button
                variant="ghost"
                size="sm"
                disabled={filtro.pagina <= 1}
                onClick={() => {
                  setLista({ cargando: true });
                  setFiltro((f) => ({ ...f, pagina: f.pagina - 1 }));
                }}
              >
                Anterior
              </Button>
              <span>
                Pagina {filtro.pagina} de {paginas}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={filtro.pagina >= paginas}
                onClick={() => {
                  setLista({ cargando: true });
                  setFiltro((f) => ({ ...f, pagina: f.pagina + 1 }));
                }}
              >
                Siguiente
              </Button>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
