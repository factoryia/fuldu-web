"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Plus, Power, RefreshCw, Search, X } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/negocios/status-badge";
import {
  buscarNegociosParaCampanasAction,
  guardarCampanasDeLaPlataformaAction,
  type ResultadoDePlataforma,
} from "@/lib/actions/campanas-de-la-plataforma";
import { DIAS, cuando, horarioLegible } from "@/lib/campanas";
import {
  ACCION_DE_CAMPANAS,
  borradorDe,
  campanas,
  diasDelLimite,
  problemasDelLimite,
  resumenDelCambio,
  sinTerminar,
  type Borrador,
} from "@/lib/campanas-de-la-plataforma";
import { toast } from "@/lib/toast";
import type {
  PlatformCampaignBusiness,
  PlatformCampaignSettings,
  PlatformCampaignSettingsInput,
} from "@/types";

type Guardar = (input: PlatformCampaignSettingsInput) => Promise<ResultadoDePlataforma<PlatformCampaignSettings>>;
type Buscar = (q: string) => Promise<ResultadoDePlataforma<PlatformCampaignBusiness[]>>;

/** El limite se escribe en Bogota; se aplica en la hora local de cada negocio. */
const ZONA = "America/Bogota";

/**
 * La configuracion de las campanas de plantillas de TODA la plataforma: si se
 * envia, a que negocios y el horario limite.
 *
 * <h3>Dos llaves distintas</h3>
 *
 * Los envios globales deciden si el trabajador inicia envios en algun sitio.
 * Los negocios habilitados deciden a quien se le deja confirmar y reanudar
 * campanas, y a quien le envia el trabajador cuando los envios estan
 * encendidos. Un negocio recibe envios solo con las dos abiertas.
 *
 * <h3>Nada se guarda sin confirmar</h3>
 *
 * Se edita en pantalla y "Revisar y guardar" ensena el antes y el despues con
 * sus consecuencias sobre las campanas que ya existen. Encender los envios o
 * abrirlos a todos los negocios pide ademas marcar que se entiende. El backend
 * vuelve a validar todo y, si otro superadministrador guardo mientras tanto,
 * no pisa nada: pide recargar.
 */
export function CampanasDeLaPlataforma({
  inicial,
  guardar = guardarCampanasDeLaPlataformaAction,
  buscar = buscarNegociosParaCampanasAction,
}: {
  inicial: PlatformCampaignSettings;
  guardar?: Guardar;
  buscar?: Buscar;
}) {
  const router = useRouter();
  const [guardada, setGuardada] = useState(inicial);
  const [borrador, setBorrador] = useState<Borrador>(() => borradorDe(inicial));
  const [revisando, setRevisando] = useState(false);
  const [entendido, setEntendido] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<{ mensaje: string; conflicto?: boolean } | null>(null);

  const { porDia, ninguno } = problemasDelLimite(borrador.filas, guardada.ceiling);
  const limiteValido = !ninguno && Object.keys(porDia).length === 0;
  const resumen = useMemo(() => resumenDelCambio(guardada, borrador), [guardada, borrador]);
  const demasiados = borrador.alcance === "SELECTED" && borrador.negocios.length > guardada.maxBusinesses;
  const valido = limiteValido && !demasiados;

  // Los que tienen campanas sin terminar, por id: para que un negocio anadido
  // desde el buscador muestre las suyas.
  const conCampanas = useMemo(() => {
    const m = new Map<string, PlatformCampaignBusiness>();
    for (const n of [...guardada.businesses, ...guardada.withCampaignsElsewhere]) m.set(n.id, n);
    return m;
  }, [guardada]);

  function cambiar(parcial: Partial<Borrador>) {
    setBorrador((b) => ({ ...b, ...parcial }));
    setError(null);
  }

  function anadir(n: PlatformCampaignBusiness) {
    if (borrador.negocios.some((x) => x.id === n.id)) return;
    cambiar({ negocios: [...borrador.negocios, conCampanas.get(n.id) ?? n] });
  }

  function quitar(id: string) {
    cambiar({ negocios: borrador.negocios.filter((x) => x.id !== id) });
  }

  async function confirmar() {
    setGuardando(true);
    setError(null);
    const r = await guardar({
      version: guardada.version,
      sendingEnabled: borrador.envios,
      scope: borrador.alcance,
      businessIds: borrador.alcance === "ALL" ? [] : borrador.negocios.map((n) => n.id),
      limit: { days: diasDelLimite(borrador.filas) },
    });
    setGuardando(false);
    if (!r.ok) {
      setError({ mensaje: r.mensaje, conflicto: r.conflicto });
      setRevisando(false);
      return;
    }
    setGuardada(r.valor);
    setBorrador(borradorDe(r.valor));
    setRevisando(false);
    toast.success(
      r.valor.sendingEnabled
        ? "Guardado. Los envios de campanas estan encendidos."
        : "Guardado. Los envios de campanas estan apagados.",
    );
  }

  const encendidos = guardada.sendingEnabled;
  const habilitados = guardada.scope === "ALL" ? "Todos" : String(guardada.businesses.length);

  return (
    <div className="space-y-6">
      {encendidos ? (
        <Alert variant="warning" title="Los envios de campanas estan encendidos">
          {guardada.scope === "ALL"
            ? "Todos los negocios pueden confirmar campanas y el trabajador les envia dentro de su horario."
            : guardada.businesses.length === 0
              ? "Pero ningun negocio esta habilitado: no sale nada."
              : `El trabajador envia las campanas de ${guardada.businesses.length === 1 ? "1 negocio habilitado" : `${guardada.businesses.length} negocios habilitados`}, dentro de su horario.`}
        </Alert>
      ) : (
        <Alert variant="info" title="Los envios de campanas estan apagados">
          Ninguna campana inicia envios en la plataforma. Los negocios habilitados pueden prepararlas y
          confirmarlas, pero quedan esperando.
        </Alert>
      )}

      {error && (
        <Alert variant="error" title={error.conflicto ? "Alguien guardo antes que tu" : "No se guardo"}>
          <p>{error.mensaje}</p>
          {error.conflicto && (
            <Button variant="outline" size="sm" className="mt-2" onClick={() => router.refresh()}>
              <RefreshCw aria-hidden />
              Recargar
            </Button>
          )}
        </Alert>
      )}

      {/* Resumen de lo guardado */}
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Dato titulo="Envios globales">
          <Badge variant={encendidos ? "warning" : "neutral"} className="w-fit">
            {encendidos ? "Encendidos" : "Apagados"}
          </Badge>
        </Dato>
        <Dato titulo="Negocios habilitados">
          <span className="text-lg font-semibold">{habilitados}</span>
          <span className="text-xs text-muted-foreground">
            {guardada.scope === "ALL" ? "Alcance: todos, tambien los nuevos" : "Alcance: elegidos uno a uno"}
          </span>
        </Dato>
        <Dato titulo="Horario limite">
          <span className="text-sm">{horarioLegible(guardada.limit).slice(0, -1).join(" · ")}</span>
          <span className="text-xs text-muted-foreground">Festivos de Colombia: siempre excluidos</span>
        </Dato>
        <Dato titulo="Ultimo cambio">
          {guardada.updatedBy ? (
            <>
              <span className="text-sm">{guardada.updatedBy.name || guardada.updatedBy.email || "Superadministrador"}</span>
              <span className="text-xs text-muted-foreground">{cuando(guardada.updatedAt, ZONA)} (hora Colombia)</span>
            </>
          ) : (
            <span className="text-sm text-muted-foreground">Sin cambios desde que se creo (valores iniciales)</span>
          )}
        </Dato>
      </dl>

      {/* 1. Envios globales */}
      <Seccion
        titulo="Envios globales"
        descripcion="Si el trabajador inicia envios de campanas en toda la plataforma. Apagado, ninguna campana envia, aunque su negocio este habilitado; el mantenimiento sigue (recupera lo atascado). Tiene efecto en la siguiente vuelta, unos 10 segundos, sin reiniciar nada."
      >
        <label className="flex items-start gap-3 rounded-lg border border-border p-3">
          <input
            type="checkbox"
            className="mt-1 size-4"
            checked={borrador.envios}
            onChange={(e) => cambiar({ envios: e.target.checked })}
            aria-describedby="envios-ayuda"
          />
          <span>
            <span className="flex items-center gap-2 font-medium">
              <Power className="size-4" aria-hidden />
              Encender los envios de campanas
            </span>
            <span id="envios-ayuda" className="block text-sm text-muted-foreground">
              Lo que ya estaba saliendo cuando se apaga (como mucho un mensaje por servidor) termina; nada nuevo
              sale despues. Apagar no pausa ni cancela campanas.
            </span>
          </span>
        </label>
      </Seccion>

      {/* 2. Negocios */}
      <Seccion
        titulo="Negocios habilitados"
        descripcion="A quien se le deja confirmar y reanudar campanas, y a quien le envia el trabajador cuando los envios estan encendidos. Quitar un negocio no cancela sus campanas: dejan de enviar hasta que se vuelva a habilitar."
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">Alcance</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="alcance"
              checked={borrador.alcance === "SELECTED"}
              onChange={() => cambiar({ alcance: "SELECTED" })}
            />
            Solo los negocios elegidos
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="alcance"
              checked={borrador.alcance === "ALL"}
              onChange={() => cambiar({ alcance: "ALL", negocios: [] })}
            />
            Todos los negocios, tambien los que se registren despues
          </label>
        </fieldset>

        {borrador.alcance === "ALL" ? (
          <Alert variant="warning" className="mt-3">
            Con &ldquo;todos&rdquo;, cualquier negocio de la plataforma puede confirmar campanas y, con los envios encendidos,
            recibir envios. Usalo solo cuando los terminos de uso y el consentimiento esten resueltos para todos.
          </Alert>
        ) : (
          <div className="mt-3 space-y-3">
            <BuscadorDeNegocios buscar={buscar} elegidos={borrador.negocios} onAnadir={anadir} />
            {borrador.negocios.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ningun negocio habilitado.</p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Negocios habilitados">
                {borrador.negocios.map((n) => (
                  <li key={n.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <span className="min-w-0 basis-full truncate font-medium sm:basis-0 sm:flex-1">{n.name}</span>
                    <StatusBadge status={n.status} />
                    {sinTerminar(n) > 0 && (
                      <Badge variant="neutral">{campanas(sinTerminar(n))} sin terminar</Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => quitar(n.id)}
                      aria-label={`Quitar ${n.name}`}
                    >
                      <X aria-hidden />
                      Quitar
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {demasiados && (
              <p className="text-sm text-destructive">
                Como mucho {guardada.maxBusinesses} negocios uno a uno; para mas, habilita todos.
              </p>
            )}
          </div>
        )}

        {guardada.withCampaignsElsewhere.length > 0 && (
          <div className="mt-4 text-sm">
            <p className="font-medium">Otros negocios con campanas sin terminar</p>
            <p className="text-muted-foreground">
              {guardada.scope === "ALL"
                ? "Hoy reciben envios porque el alcance es todos. Si pasas a elegidos y no estan en la lista, dejan de enviar."
                : "No estan habilitados: sus campanas no envian ni se pueden reanudar."}
            </p>
            <ul className="mt-1 list-inside list-disc text-muted-foreground">
              {guardada.withCampaignsElsewhere.map((n) => (
                <li key={n.id}>
                  {n.name}: {campanas(sinTerminar(n))}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Seccion>

      {/* 3. Horario limite */}
      <Seccion
        titulo="Horario limite"
        descripcion="El horario que ningun negocio puede pasar. Al enviar vale la interseccion con el horario de cada negocio, asi que si lo estrechas, las campanas en marcha lo respetan desde su siguiente envio."
      >
        <Alert variant="info" className="mb-3">
          La Ley 2300 de 2023 es el techo: desde aqui solo se puede estrechar. Las horas se aplican en la hora
          local de la zona que cada negocio elige en sus ajustes de campanas (por defecto {ZONA}). Los festivos
          nacionales de Colombia siempre se excluyen y no se pueden habilitar desde aqui.
        </Alert>
        <fieldset className="space-y-2">
          <legend className="sr-only">Dias y franjas del limite</legend>
          {DIAS.map((d) => {
            const f = borrador.filas[d.id];
            const tope = guardada.ceiling.days.find((x) => x.day === d.id);
            const fila = (parcial: Partial<typeof f>) =>
              cambiar({ filas: { ...borrador.filas, [d.id]: { ...f, ...parcial } } });
            return (
              <div
                key={d.id}
                className="grid grid-cols-[7rem_1fr] items-center gap-2 sm:grid-cols-[8rem_8rem_8rem_1fr]"
              >
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={f.activo}
                    disabled={!tope && !f.activo}
                    onChange={(e) => fila({ activo: e.target.checked })}
                  />
                  {d.nombre}
                </label>
                {!tope && !f.activo ? (
                  <span className="text-xs text-muted-foreground sm:col-span-3">No lo permite la Ley 2300</span>
                ) : f.activo ? (
                  <>
                    <span className="col-start-2 flex gap-2 sm:col-start-auto sm:contents">
                      <Input
                        type="time"
                        step={60}
                        aria-label={`${d.nombre}, desde`}
                        value={f.desde}
                        min={tope?.from}
                        max={tope?.to}
                        onChange={(e) => fila({ desde: e.target.value })}
                      />
                      <Input
                        type="time"
                        step={60}
                        aria-label={`${d.nombre}, hasta`}
                        value={f.hasta}
                        min={tope?.from}
                        max={tope?.to}
                        onChange={(e) => fila({ hasta: e.target.value })}
                      />
                    </span>
                    <span className="col-start-2 text-xs sm:col-start-auto">
                      {porDia[d.id] ? (
                        <span className="text-destructive">{porDia[d.id]}</span>
                      ) : (
                        <span className="text-muted-foreground">
                          Ley 2300: {tope?.from} a {tope?.to}
                        </span>
                      )}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground sm:col-span-3">No se envia</span>
                )}
              </div>
            );
          })}
          {ninguno && <p className="text-sm text-destructive">Habilita al menos un dia.</p>}
        </fieldset>
      </Seccion>

      {/* Guardar */}
      <div className="sticky bottom-0 -mx-1 flex flex-col gap-2 border-t border-border bg-background/95 px-1 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-end">
        <p className="text-sm text-muted-foreground sm:mr-auto">
          {resumen.hayCambios ? "Tienes cambios sin guardar." : "Sin cambios."}
        </p>
        <Button
          variant="outline"
          disabled={!resumen.hayCambios || guardando}
          onClick={() => {
            setBorrador(borradorDe(guardada));
            setError(null);
          }}
        >
          Descartar cambios
        </Button>
        <Button
          disabled={!resumen.hayCambios || !valido || guardando}
          onClick={() => {
            setEntendido(false);
            setRevisando(true);
          }}
        >
          Revisar y guardar
        </Button>
      </div>

      {/* Historial */}
      <section aria-labelledby="historial-campanas" className="space-y-2">
        <h2 id="historial-campanas" className="text-base font-semibold">
          Ultimos cambios
        </h2>
        {guardada.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavia no hay cambios en la bitacora.</p>
        ) : (
          <ul className="space-y-2">
            {guardada.history.map((h, i) => (
              <li key={`${h.occurredAt}-${i}`} className="rounded-lg border border-border p-3 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">{ACCION_DE_CAMPANAS[h.action] ?? h.action}</span>
                  <span className="text-muted-foreground">
                    {h.actorName || h.actorEmail || "Origen no identificado"} · {cuando(h.occurredAt, ZONA)}
                  </span>
                </div>
                {h.summary && <p className="mt-1 break-words text-muted-foreground">{h.summary}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {revisando && (
        <Dialog
          title="Revisar los cambios"
          description="Se guardan juntos o no se guarda nada, y quedan en la bitacora de la plataforma con tu nombre."
          onClose={() => {
            if (!guardando) setRevisando(false);
          }}
          size="lg"
        >
          <div className="space-y-4">
            <div>
              <p className="mb-1 text-sm font-medium">Que cambia</p>
              <ul className="list-inside list-disc space-y-1 text-sm">
                {resumen.lineas.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            {resumen.avisos.length > 0 && (
              <Alert variant="warning" title="Que pasa con las campanas">
                <ul className="list-inside list-disc space-y-1">
                  {resumen.avisos.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </Alert>
            )}
            {resumen.riesgo && (
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={entendido}
                  onChange={(e) => setEntendido(e.target.checked)}
                />
                Entiendo que con esto pueden salir mensajes de WhatsApp en nombre de los negocios habilitados.
              </label>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setRevisando(false)} disabled={guardando}>
                Volver
              </Button>
              <Button
                variant={resumen.riesgo ? "destructive" : "primary"}
                loading={guardando}
                disabled={resumen.riesgo && !entendido}
                onClick={() => void confirmar()}
              >
                Si, guardar
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-semibold">{titulo}</h2>
      <p className="mb-3 mt-1 text-sm text-muted-foreground">{descripcion}</p>
      {children}
    </section>
  );
}

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="mt-1 flex flex-col gap-0.5">{children}</dd>
    </div>
  );
}

/** Buscar negocios por nombre para habilitarlos. Nunca se teclea un id. */
function BuscadorDeNegocios({
  buscar,
  elegidos,
  onAnadir,
}: {
  buscar: Buscar;
  elegidos: PlatformCampaignBusiness[];
  onAnadir: (n: PlatformCampaignBusiness) => void;
}) {
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState<PlatformCampaignBusiness[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  useEffect(() => {
    const texto = q.trim();
    if (texto.length < 2) return;
    let vigente = true;
    const t = window.setTimeout(async () => {
      setBuscando(true);
      const r = await buscar(texto);
      if (!vigente) return;
      setBuscando(false);
      if (r.ok) {
        setResultados(r.valor);
        setFallo(null);
      } else {
        setResultados([]);
        setFallo(r.mensaje);
      }
    }, 300);
    return () => {
      vigente = false;
      window.clearTimeout(t);
    };
  }, [q, buscar]);

  const ids = new Set(elegidos.map((n) => n.id));
  const corto = q.trim().length < 2;

  return (
    <div className="space-y-2">
      <label htmlFor="buscar-negocio" className="text-sm font-medium">
        Anadir un negocio
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id="buscar-negocio"
          type="search"
          className="pl-9"
          placeholder="Nombre del negocio"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoComplete="off"
        />
      </div>
      {!corto && buscando && <p className="text-xs text-muted-foreground">Buscando...</p>}
      {!corto && fallo && <p className="text-xs text-destructive">{fallo}</p>}
      {!corto && !buscando && !fallo && resultados.length === 0 && (
        <p className="text-xs text-muted-foreground">Ningun negocio con ese nombre.</p>
      )}
      {!corto && resultados.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Resultados de la busqueda">
          {resultados.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
              <Megaphone className="hidden size-4 text-muted-foreground sm:block" aria-hidden />
              <span className="min-w-0 basis-full truncate sm:basis-0 sm:flex-1">{n.name}</span>
              <StatusBadge status={n.status} />
              <Button
                variant="outline"
                size="sm"
                disabled={ids.has(n.id)}
                onClick={() => onAnadir(n)}
                aria-label={`Habilitar ${n.name}`}
              >
                <Plus aria-hidden />
                {ids.has(n.id) ? "Ya esta" : "Habilitar"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
