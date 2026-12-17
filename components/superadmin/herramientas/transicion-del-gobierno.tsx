"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import { ejecutarLoteAction, vistaGlobalDelGobiernoAction } from "@/lib/actions/gobierno-de-herramientas";
import { MODO, PASO, RESULTADO_DEL_LOTE, elegiblesPara } from "@/lib/gobierno-de-herramientas";
import { BLOQUEO } from "@/lib/herramientas-del-agente";
import { HERENCIA } from "@/lib/herramientas-del-negocio";
import { toast } from "@/lib/toast";
import type { GovernanceBatchResult, GovernanceOverview, GovernanceStep } from "@/types";

export type AccionesDeLaTransicion = {
  recargar: () => Promise<ResultadoDePlataforma<GovernanceOverview>>;
  ejecutar: (paso: GovernanceStep, ids: string[]) => Promise<ResultadoDePlataforma<GovernanceBatchResult>>;
};

const POR_DEFECTO: AccionesDeLaTransicion = { recargar: vistaGlobalDelGobiernoAction, ejecutar: ejecutarLoteAction };

const PASOS: GovernanceStep[] = ["HERENCIA_DEL_NEGOCIO", "HERENCIA_DE_LOS_AGENTES", "PASAR_A_SOMBRA"];

/**
 * La transicion de todos los negocios al gobierno de herramientas (fase 5): en
 * que punto esta cada uno y la preparacion por lotes.
 *
 * <h3>Lo que no hace</h3>
 *
 * No pasa a nadie a GOBERNADO: eso se decide negocio por negocio en su ficha,
 * con su lista de requisitos. Aqui solo los pasos que no cambian lo que reciben
 * los agentes (disponibilidad, herencia de los agentes, SOMBRA), en el orden
 * fijo, para unos pocos negocios elegidos a mano despues de ver la vista previa
 * y con confirmacion. Nada se ejecuta al abrir la pantalla.
 */
export function TransicionDelGobierno({
  inicial,
  acciones = POR_DEFECTO,
}: {
  inicial: GovernanceOverview | null;
  acciones?: AccionesDeLaTransicion;
}) {
  const router = useRouter();
  const [vista, setVista] = useState(inicial);
  const [error, setError] = useState<string | null>(inicial ? null : "No se pudo leer el estado de los negocios.");
  const [paso, setPaso] = useState<GovernanceStep>("HERENCIA_DEL_NEGOCIO");
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [revisando, setRevisando] = useState(false);
  const [ejecutando, setEjecutando] = useState(false);
  const [resultado, setResultado] = useState<GovernanceBatchResult | null>(null);

  const candidatos = useMemo(() => (vista ? elegiblesPara(paso, vista.negocios) : []), [vista, paso]);
  const maximo = vista?.maximoPorLote ?? 10;

  async function recargar() {
    const r = await acciones.recargar();
    if (r.ok) {
      setVista(r.valor);
      setError(null);
    } else {
      setError(r.mensaje);
    }
  }

  function elegirPaso(p: GovernanceStep) {
    setPaso(p);
    setElegidos([]);
    setResultado(null);
  }

  function alternar(id: string) {
    setElegidos((antes) => {
      if (antes.includes(id)) return antes.filter((x) => x !== id);
      if (antes.length >= maximo) return antes;
      return [...antes, id];
    });
  }

  async function ejecutar() {
    setEjecutando(true);
    const r = await acciones.ejecutar(paso, elegidos);
    setEjecutando(false);
    setRevisando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    setResultado(r.valor);
    setElegidos([]);
    const hechos = r.valor.negocios.filter((n) => n.resultado === "HECHO").length;
    toast.success(`${PASO[paso].titulo}: ${hechos} de ${r.valor.negocios.length} negocios`);
    await recargar();
    router.refresh();
  }

  if (!vista) {
    return (
      <section className="space-y-3" aria-label="Transicion al gobierno">
        <h2 className="text-base font-semibold">Transicion al gobierno de herramientas</h2>
        <Alert variant="error" title="No se pudo">
          {error}
        </Alert>
      </section>
    );
  }

  const t = vista.totales;
  const nombres = new Map(vista.negocios.map((n) => [n.businessId, n.nombre]));

  return (
    <section className="space-y-5" aria-label="Transicion al gobierno">
      <div>
        <h2 className="text-base font-semibold">Transicion al gobierno de herramientas</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Prepara los negocios de antes por lotes: disponibilidad, herencia de sus agentes y SOMBRA. GOBERNADO se
          activa negocio por negocio desde su ficha, cuando cumple sus requisitos.
        </p>
      </div>

      {error && (
        <Alert variant="error" title="No se pudo">
          {error}
        </Alert>
      )}

      <dl className="grid gap-3 sm:grid-cols-4 xl:grid-cols-8" aria-label="Totales">
        <Cifra titulo="Negocios" valor={t.negocios} />
        <Cifra titulo="Legado" valor={t.legado} />
        <Cifra titulo="Sombra" valor={t.sombra} />
        <Cifra titulo="Gobernado" valor={t.gobernado} />
        <Cifra titulo="Agentes sin herencia" valor={t.agentesPendientes} />
        <Cifra titulo="Agentes sin marca" valor={t.agentesSinMarca} />
        <Cifra titulo="Con diferencias tecnicas" valor={t.conDiferenciasTecnicas} />
        <Cifra titulo="Listos para GOBERNADO" valor={t.listosParaGobernado} />
      </dl>

      {vista.herramientasQueFaltan.length > 0 && (
        <Alert variant="warning" title="Herramientas historicas que no se pueden heredar">
          <ul className="list-disc space-y-0.5 pl-5" aria-label="Herramientas que faltan">
            {vista.herramientasQueFaltan.map((h) => (
              <li key={`${h.clave}|${h.motivo}`}>
                {h.clave}: {BLOQUEO[h.motivo]} ({h.negocios} negocio(s))
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Paso">
          {PASOS.map((p, i) => (
            <Button key={p} size="sm" variant={p === paso ? "primary" : "outline"} onClick={() => elegirPaso(p)}>
              {i + 1}. {PASO[p].titulo}
            </Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{PASO[paso].detalle}</p>
        {candidatos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ningun negocio esta listo para este paso.</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {candidatos.length} negocio(s) listos. Elige hasta {maximo} por lote ({elegidos.length} elegidos).
            </p>
            <ul className="grid gap-1.5 sm:grid-cols-2" aria-label="Negocios para este paso">
              {candidatos.map((n) => (
                <li key={n.businessId}>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={elegidos.includes(n.businessId)}
                      disabled={!elegidos.includes(n.businessId) && elegidos.length >= maximo}
                      onChange={() => alternar(n.businessId)}
                      aria-label={n.nombre}
                    />
                    {n.nombre}
                  </label>
                </li>
              ))}
            </ul>
            <Button size="sm" disabled={elegidos.length === 0} onClick={() => setRevisando(true)}>
              Revisar el lote
            </Button>
          </>
        )}
        {resultado && (
          <ul className="space-y-1" aria-label="Resultado del lote">
            {resultado.negocios.map((n) => (
              <li key={n.businessId} className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant={RESULTADO_DEL_LOTE[n.resultado].variante}>{RESULTADO_DEL_LOTE[n.resultado].titulo}</Badge>
                <span className="font-medium">{n.nombre}</span>
                <span className="text-muted-foreground">{n.detalle}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-border">
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Negocio</TableHeaderCell>
              <TableHeaderCell>Modo</TableHeaderCell>
              <TableHeaderCell>Disponibilidad</TableHeaderCell>
              <TableHeaderCell>Agentes</TableHeaderCell>
              <TableHeaderCell>Pendiente</TableHeaderCell>
              <TableHeaderCell>Siguiente paso</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {vista.negocios.map((n) => (
              <TableRow key={n.businessId} data-negocio={n.businessId}>
                <TableCell className="py-2">
                  <Link href={`/negocios/${n.businessId}`} className="font-medium hover:underline">
                    {n.nombre}
                  </Link>
                </TableCell>
                {n.error ? (
                  <TableCell className="py-2 text-destructive" colSpan={5}>
                    {n.error}
                  </TableCell>
                ) : (
                  <>
                    <TableCell className="py-2">
                      {n.modo && <Badge variant={MODO[n.modo].variante}>{MODO[n.modo].titulo}</Badge>}
                      {n.listoParaGobernado && <Badge className="ml-1" variant="success">Listo</Badge>}
                    </TableCell>
                    <TableCell className="py-2 text-muted-foreground">
                      {n.herenciaDelNegocio ? HERENCIA[n.herenciaDelNegocio].titulo : "-"}
                    </TableCell>
                    <TableCell className="py-2 tabular-nums">
                      {n.agentes
                        ? `${n.agentes.completos + n.agentes.nuevos} de ${n.agentes.total}` +
                          (n.agentes.pendientes + n.agentes.incompletos > 0
                            ? ` · ${n.agentes.pendientes + n.agentes.incompletos} sin herencia`
                            : "")
                        : "-"}
                    </TableCell>
                    <TableCell className="py-2 text-xs text-muted-foreground">
                      {[
                        n.diferenciasTecnicas > 0 ? `${n.diferenciasTecnicas} dif. tecnica(s)` : null,
                        n.inconsistencias > 0 ? `${n.inconsistencias} inconsistencia(s)` : null,
                        n.excepcionesPendientes > 0 ? `${n.excepcionesPendientes} excepcion(es)` : null,
                        n.bloqueos > 0 ? `${n.bloqueos} bloqueo(s)` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "-"}
                    </TableCell>
                    <TableCell className="py-2 text-sm">{n.siguiente ? PASO[n.siguiente].titulo : "-"}</TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {revisando && (
        <Dialog
          title={PASO[paso].titulo}
          description={`${elegidos.length} negocio(s)`}
          onClose={() => setRevisando(false)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRevisando(false)} disabled={ejecutando}>
                Cancelar
              </Button>
              <Button onClick={() => void ejecutar()} loading={ejecutando}>
                Ejecutar en {elegidos.length} negocio(s)
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-sm">
            <p>{PASO[paso].detalle}</p>
            <ul className="list-disc space-y-0.5 pl-5" aria-label="Negocios del lote">
              {elegidos.map((id) => (
                <li key={id}>{nombres.get(id) ?? id}</li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Cada negocio va por separado: si uno falla, los demas siguen y se puede repetir sin duplicar nada.
            </p>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function Cifra({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums">{valor}</dd>
    </div>
  );
}
