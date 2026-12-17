"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Lock, Wrench } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import {
  fichaDeHerramientaAction,
  guardarHerramientaDelCatalogoAction,
} from "@/lib/actions/herramientas-de-la-plataforma";
import { cuando } from "@/lib/campanas";
import {
  ALCANCE,
  AVISO,
  ESTADO,
  MODO,
  OTROS,
  alcanceDe,
  conteo,
  estadosPosibles,
  filtrar,
  hayCambios,
  nombreDelModulo,
  type FiltroDeEstado,
} from "@/lib/herramientas-de-la-plataforma";
import { toast } from "@/lib/toast";
import type {
  AgentToolCatalogInput,
  AgentToolCatalogItem,
  AgentToolCategory,
  AgentToolDetail,
  AgentToolHistoryEntry,
  AgentToolStatus,
} from "@/types";

type Guardar = (clave: string, input: AgentToolCatalogInput) => Promise<ResultadoDePlataforma<AgentToolDetail>>;
type Ficha = (clave: string) => Promise<ResultadoDePlataforma<AgentToolDetail>>;

const VARIANTE_DE_ESTADO: Record<AgentToolStatus, "success" | "warning" | "danger"> = {
  PUBLICADA: "success",
  SIN_PUBLICAR: "warning",
  RETIRADA: "danger",
};

/**
 * El catalogo de herramientas de los agentes de CLIENTES: que publica la
 * plataforma y como lo clasifica.
 *
 * Todo lo que se pinta sale del backend: las herramientas (del registro del
 * codigo), sus etiquetas, lo que piden y lo que se decidio sobre ellas. No hay
 * una lista de herramientas en el frontend. Las del equipo salen marcadas y sin
 * nada que publicar: no forman parte de este catalogo.
 *
 * Una herramienta puede estar en varias categorias y sigue siendo una: al
 * filtrar por cualquiera de ellas aparece, y se edita siempre la misma.
 */
export function CatalogoDeHerramientas({
  inicial,
  categorias,
  guardar = guardarHerramientaDelCatalogoAction,
  ficha = fichaDeHerramientaAction,
}: {
  inicial: AgentToolCatalogItem[];
  categorias: AgentToolCategory[];
  guardar?: Guardar;
  ficha?: Ficha;
}) {
  const router = useRouter();
  const [herramientas, setHerramientas] = useState(inicial);
  const [categoria, setCategoria] = useState("TODAS");
  const [estado, setEstado] = useState<FiltroDeEstado>("TODOS");
  const [abierta, setAbierta] = useState<string | null>(null);

  const visibles = useMemo(() => filtrar(herramientas, categoria, estado), [herramientas, categoria, estado]);
  const n = conteo(herramientas);
  const nombreDe = useMemo(() => new Map(categorias.map((c) => [c.key, c.label])), [categorias]);
  const seleccionada = herramientas.find((h) => h.key === abierta) ?? null;

  return (
    <div className="space-y-6">
      <Alert variant="info" title="Por ahora no cambia lo que reciben los agentes">
        Aqui se decide que herramientas publica la plataforma para los agentes de clientes y como se
        clasifican. Que tenga cada negocio y cada agente se configura en las fases siguientes; hasta
        entonces los agentes siguen recibiendo lo mismo que hoy.
      </Alert>

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Cifra titulo="Publicadas" valor={n.publicadas} />
        <Cifra titulo="Sin publicar" valor={n.sinPublicar} />
        <Cifra titulo="Retiradas" valor={n.retiradas} />
        <Cifra titulo="Solo del equipo" valor={n.delEquipo} />
        <Cifra titulo="Con avisos" valor={n.conAvisos} />
      </dl>

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Categoria</span>
          <SelectNative
            aria-label="Filtrar por categoria"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="w-52"
          >
            <option value="TODAS">Todas</option>
            {categorias.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </SelectNative>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Estado</span>
          <SelectNative
            aria-label="Filtrar por estado"
            value={estado}
            onChange={(e) => setEstado(e.target.value as FiltroDeEstado)}
            className="w-52"
          >
            <option value="TODOS">Todos</option>
            <option value="PUBLICADA">{ESTADO.PUBLICADA}</option>
            <option value="SIN_PUBLICAR">{ESTADO.SIN_PUBLICAR}</option>
            <option value="RETIRADA">{ESTADO.RETIRADA}</option>
            <option value="EQUIPO">{ALCANCE.EQUIPO}</option>
          </SelectNative>
        </label>
        <p className="pb-2 text-sm text-muted-foreground" aria-live="polite">
          {visibles.length} de {herramientas.length}
        </p>
      </div>

      {visibles.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="Ninguna herramienta con ese filtro"
          description="Prueba con otra categoria u otro estado."
        />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Herramienta</TableHeaderCell>
                <TableHeaderCell>Descripcion</TableHeaderCell>
                <TableHeaderCell>Categorias</TableHeaderCell>
                <TableHeaderCell>Modulos requeridos</TableHeaderCell>
                <TableHeaderCell>Tipo de asignacion</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Alcance</TableHeaderCell>
                <TableHeaderCell>
                  <span className="sr-only">Acciones</span>
                </TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {visibles.map((h) => (
                <TableRow key={h.key} data-herramienta={h.key}>
                  <TableCell className="min-w-56 py-3">
                    <p className="font-medium">{h.label}</p>
                    <p className="font-mono text-xs text-muted-foreground">{h.key}</p>
                    {h.warnings.length > 0 && (
                      <ul className="mt-1 space-y-0.5">
                        {h.warnings.map((w) => (
                          <li key={w} className="flex items-center gap-1 text-xs text-[var(--warning,#b45309)]">
                            <AlertTriangle className="size-3 shrink-0" aria-hidden />
                            {AVISO[w]}
                          </li>
                        ))}
                      </ul>
                    )}
                  </TableCell>
                  <TableCell className="min-w-64 py-3 text-muted-foreground">
                    {h.description || "Sin descripcion"}
                  </TableCell>
                  <TableCell className="py-3">
                    <Categorias h={h} nombreDe={nombreDe} />
                  </TableCell>
                  <TableCell className="py-3 text-muted-foreground">
                    {h.requiredModules.length === 0 ? "Ninguno" : h.requiredModules.map(nombreDelModulo).join(", ")}
                  </TableCell>
                  <TableCell className="py-3 text-muted-foreground">
                    {h.assignmentMode ? MODO[h.assignmentMode].titulo : "-"}
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex flex-wrap gap-1">
                      <Estado h={h} />
                      {h.mandatory && (
                        <Badge className="whitespace-nowrap">
                          <Lock className="size-3" aria-hidden />
                          Obligatoria
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="py-3">
                    <Alcance h={h} />
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAbierta(h.key)}
                      aria-label={`${h.publishable ? "Editar" : "Ver"} ${h.label}`}
                    >
                      {h.publishable ? "Editar" : "Ver"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {seleccionada && (
        <FichaDeHerramienta
          // Una ficha nueva por herramienta: su borrador no se arrastra a otra.
          key={seleccionada.key}
          herramienta={seleccionada}
          categorias={categorias}
          guardar={guardar}
          ficha={ficha}
          onClose={() => setAbierta(null)}
          onGuardada={(detalle) => {
            setHerramientas((todas) => todas.map((h) => (h.key === detalle.tool.key ? detalle.tool : h)));
            toast.success(`${detalle.tool.label}: guardada`);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Cifra({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="text-xl font-semibold tabular-nums">{valor}</dd>
    </div>
  );
}

function Categorias({ h, nombreDe }: { h: AgentToolCatalogItem; nombreDe: Map<string, string> }) {
  if (h.teamOnly) return <span className="text-muted-foreground">-</span>;
  if (h.categories.length === 0) {
    return <span className="text-muted-foreground">Otros (sin categoria)</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {h.categories.map((c) => (
        <Badge key={c}>{nombreDe.get(c) ?? c}</Badge>
      ))}
    </div>
  );
}

function Estado({ h }: { h: AgentToolCatalogItem }) {
  if (h.status === null) return <Badge className="whitespace-nowrap">No publicable</Badge>;
  return (
    <Badge variant={VARIANTE_DE_ESTADO[h.status]} className="whitespace-nowrap">
      {ESTADO[h.status]}
    </Badge>
  );
}

function Alcance({ h }: { h: AgentToolCatalogItem }) {
  const alcance = alcanceDe(h);
  if (alcance === "EQUIPO") {
    return (
      <Badge variant="warning" className="whitespace-nowrap">
        <Lock className="size-3" aria-hidden />
        {ALCANCE.EQUIPO}
      </Badge>
    );
  }
  return (
    <Badge variant={alcance === "HUERFANA" ? "danger" : "neutral"} className="whitespace-nowrap">
      {ALCANCE[alcance]}
    </Badge>
  );
}

/**
 * El modal de una herramienta: su ficha tecnica, lo que hace, su historial y, si
 * se puede, su estado y sus categorias. Se guarda con el boton, nunca al marcar:
 * retirar una herramienta es una decision, no un clic de paso.
 */
function FichaDeHerramienta({
  herramienta: h,
  categorias,
  guardar,
  ficha,
  onClose,
  onGuardada,
}: {
  herramienta: AgentToolCatalogItem;
  categorias: AgentToolCategory[];
  guardar: Guardar;
  ficha: Ficha;
  onClose: () => void;
  onGuardada: (detalle: AgentToolDetail) => void;
}) {
  const [estado, setEstado] = useState<AgentToolStatus>(h.status ?? "SIN_PUBLICAR");
  const [elegidas, setElegidas] = useState<string[]>(h.categories);
  const [historial, setHistorial] = useState<AgentToolHistoryEntry[] | null>(null);
  const [errorDelHistorial, setErrorDelHistorial] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    ficha(h.key).then((r) => {
      if (!vigente) return;
      if (r.ok) setHistorial(r.valor.history);
      else setErrorDelHistorial(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [ficha, h.key]);

  const cambios = h.publishable && hayCambios(h, { status: estado, categories: elegidas });

  function alternar(clave: string) {
    setElegidas((actuales) =>
      actuales.includes(clave) ? actuales.filter((c) => c !== clave) : [...actuales, clave],
    );
  }

  async function guardarCambios() {
    setGuardando(true);
    setError(null);
    const r = await guardar(h.key, { status: estado, categories: elegidas });
    setGuardando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    setHistorial(r.valor.history);
    onGuardada(r.valor);
    onClose();
  }

  return (
    <Dialog
      title={h.label}
      description={<span className="font-mono">{h.key}</span>}
      onClose={() => {
        if (!guardando) onClose();
      }}
      size="lg"
      footer={
        h.publishable ? (
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={guardando}>
              Cancelar
            </Button>
            <Button onClick={guardarCambios} disabled={!cambios || guardando} loading={guardando}>
              Guardar
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {error && (
          <Alert variant="error" title="No se guardo">
            {error}
          </Alert>
        )}

        {h.teamOnly && (
          <Alert variant="warning" title="Exclusiva del asistente del equipo">
            No forma parte del catalogo de los agentes de clientes y no se puede publicar ni clasificar. Lee o
            escribe cosas del negocio que un cliente no debe poder provocar.
          </Alert>
        )}
        {h.mandatory && (
          <Alert variant="info" title="Obligatoria para los agentes de clientes">
            Es la salida de todo agente cuando no puede resolver algo: no se puede retirar del catalogo ni
            deshabilitar en un negocio. Sus categorias si se pueden cambiar.
          </Alert>
        )}
        {!h.inCode && (
          <Alert variant="error" title="Huerfana">
            Tiene fila en el catalogo pero su clase ya no existe en el codigo: no se puede cambiar y no la recibe
            ningun agente.
          </Alert>
        )}

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Que hace</h3>
          <p className="text-sm text-muted-foreground">{h.description || "Sin descripcion"}</p>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Ficha tecnica</h3>
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[12rem_1fr]">
            <dt className="text-muted-foreground">Nombre tecnico</dt>
            <dd className="font-mono">{h.key}</dd>
            <dt className="text-muted-foreground">Alcance</dt>
            <dd>{ALCANCE[alcanceDe(h)]}</dd>
            <dt className="text-muted-foreground">Modulos requeridos</dt>
            <dd>{h.requiredModules.length === 0 ? "Ninguno" : h.requiredModules.map(nombreDelModulo).join(", ")}</dd>
            <dt className="text-muted-foreground">Tipo de asignacion</dt>
            <dd>
              {h.assignmentMode ? (
                <>
                  {MODO[h.assignmentMode].titulo}
                  <span className="block text-xs text-muted-foreground">{MODO[h.assignmentMode].detalle}</span>
                </>
              ) : (
                "-"
              )}
            </dd>
            <dt className="text-muted-foreground">En el catalogo</dt>
            <dd>{h.registered ? "Si" : "No: nadie la ha decidido"}</dd>
          </dl>
          {h.warnings.length > 0 && (
            <ul className="space-y-1 pt-1">
              {h.warnings.map((w) => (
                <li key={w} className="flex items-center gap-1.5 text-sm text-[var(--warning,#b45309)]">
                  <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                  {AVISO[w]}
                </li>
              ))}
            </ul>
          )}
        </section>

        {h.publishable && (
          <>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Estado</legend>
              <div className="flex flex-wrap gap-4">
                {estadosPosibles(h.status, h.mandatory).map((s) => (
                  <label key={s} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={`estado-${h.key}`}
                      value={s}
                      checked={estado === s}
                      onChange={() => setEstado(s)}
                      disabled={guardando}
                    />
                    {ESTADO[s]}
                  </label>
                ))}
              </div>
              {h.status === "PUBLICADA" && estado === "RETIRADA" && (
                <p className="text-xs text-muted-foreground">
                  Retirarla no la borra: se puede volver a publicar y conserva sus categorias.
                </p>
              )}
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Categorias</legend>
              <p className="text-xs text-muted-foreground">
                Puede estar en varias. Son para ordenar el catalogo: no cambian que modulos necesita.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {categorias.map((c) => (
                  <label key={c.key} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={elegidas.includes(c.key)}
                      onChange={() => alternar(c.key)}
                      disabled={guardando}
                      aria-label={c.label}
                    />
                    <span>
                      {c.label}
                      {c.productModule && (
                        <span className="ml-1 text-xs text-muted-foreground">
                          ({nombreDelModulo(c.productModule)})
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
              {elegidas.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Sin categorias: se ensenara en {categorias.find((c) => c.key === OTROS)?.label ?? "Otros"}.
                </p>
              )}
            </fieldset>
          </>
        )}

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Ultimos cambios</h3>
          {errorDelHistorial ? (
            <p className="text-sm text-muted-foreground">{errorDelHistorial}</p>
          ) : historial === null ? (
            <p className="text-sm text-muted-foreground">Cargando el historial...</p>
          ) : historial.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavia no hay cambios en la bitacora.</p>
          ) : (
            <ul className="space-y-2">
              {historial.map((e, i) => (
                <li key={`${e.occurredAt}-${i}`} className="rounded-lg border border-border p-3 text-sm">
                  <span className="text-muted-foreground">
                    {e.actorName || e.actorEmail || "Origen no identificado"} · {cuando(e.occurredAt)}
                  </span>
                  {e.summary && <p className="mt-1 break-words">{e.summary}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Dialog>
  );
}
