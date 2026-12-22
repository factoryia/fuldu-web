"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { GitCompareArrows } from "lucide-react";

import { consultarInformeDeStockLuciaAction, pedirInformeDeStockLuciaAction } from "@/lib/actions/lucia";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import type {
  EstadoDelInformeDeStockLucia as Estado,
  GrupoDelCruceDeStock as Grupo,
  ItemDelCruceDeStock as Item,
} from "@/types";

/** Un stock asi no es de una sede: Lucia lo reporta para un kit sin componentes. */
const STOCK_IMPOSIBLE = 1_000_000;

/** Filas que se pintan por grupo; la busqueda mira todas las que llegaron. */
const FILAS = 200;

function fecha(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

function numero(n: number | null) {
  return n == null ? "—" : n.toLocaleString("es-CO");
}

function coincide(i: Item, buscado: string) {
  if (buscado === "") return true;
  return `${i.codigo ?? ""} ${i.nombre ?? ""}`.toLowerCase().includes(buscado);
}

function GrupoDelCruce({ titulo, ayuda, grupo, buscado }: { titulo: string; ayuda: string; grupo: Grupo; buscado: string }) {
  const encontrados = grupo.ejemplos.filter((i) => coincide(i, buscado));
  const visibles = encontrados.slice(0, FILAS);
  if (grupo.total === 0) return null;
  return (
    <details className="rounded-lg border border-border" open={buscado !== "" && visibles.length > 0}>
      <summary className="cursor-pointer px-3 py-2 text-sm">
        <span className="font-medium">{titulo}: {numero(grupo.total)}</span>
        <span className="text-muted-foreground"> · {ayuda}</span>
      </summary>
      {visibles.length === 0 ? (
        <p className="px-3 pb-3 text-sm text-muted-foreground">
          Ninguno de este grupo coincide con la busqueda.
        </p>
      ) : (
        <div className="overflow-x-auto px-3 pb-3">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Codigo</th>
                <th className="py-1 pr-3 font-normal">Producto</th>
                <th className="py-1 pr-3 text-right font-normal">En mezzi</th>
                <th className="py-1 text-right font-normal">En Lucia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visibles.map((i, n) => (
                <tr key={`${i.codigo ?? ""}-${n}`}>
                  <td className="py-1 pr-3"><code>{i.codigo ?? "—"}</code></td>
                  <td className="py-1 pr-3">{i.nombre ?? "—"}</td>
                  <td className="py-1 pr-3 text-right tabular-nums">{numero(i.enMezzi)}</td>
                  <td className="py-1 text-right tabular-nums">
                    {numero(i.enLucia)}
                    {i.enLucia != null && i.enLucia >= STOCK_IMPOSIBLE ? (
                      <span className="ml-2 text-destructive">revisar: parece un kit</span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {encontrados.length > visibles.length ? (
            <p className="pt-2 text-xs text-muted-foreground">
              Se muestran {numero(visibles.length)} de {numero(buscado === "" ? grupo.total : encontrados.length)}.
              Busca un codigo para ver uno puntual.
            </p>
          ) : null}
        </div>
      )}
    </details>
  );
}

/**
 * El cruce del stock de mezzi contra lo que dice Lucia (V329): se pide aqui, tarda unos minutos porque Lucia limita
 * las peticiones, y solo lee. Sirve para decidir si se enciende la sincronizacion, que si cambia el stock.
 *
 * @param cadaMs cada cuanto se pregunta como va; las pruebas lo bajan
 */
export function InformeDeStockLucia({ businessId, inicial, cadaMs = 5000 }: {
  businessId: string;
  inicial: Estado | null;
  cadaMs?: number;
}) {
  const [estado, setEstado] = useState<Estado | null>(inicial);
  const [buscar, setBuscar] = useState("");
  const [pendiente, startTransition] = useTransition();
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  const enCurso = estado?.enCurso ?? false;

  // Mientras el cruce corre en el servidor, se pregunta cada tanto como va.
  useEffect(() => {
    if (!enCurso) return;
    const id = setInterval(async () => {
      const r = await consultarInformeDeStockLuciaAction(businessId);
      if (!vivo.current || !r.ok) return;
      // null = el servidor se reinicio y perdio el cruce: se deja de esperar.
      setEstado(r.valor ?? { enCurso: false, empezo: null, informe: null, error: "El servidor se reinicio y la comparacion se perdio. Pidela otra vez." });
    }, cadaMs);
    return () => clearInterval(id);
  }, [enCurso, businessId, cadaMs]);

  function pedir() {
    startTransition(async () => {
      const r = await pedirInformeDeStockLuciaAction(businessId);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setEstado(r.valor);
    });
  }

  const informe = estado?.informe ?? null;
  const buscado = buscar.trim().toLowerCase();
  const sospechosos = useMemo(() => {
    if (!informe) return 0;
    return [informe.distintos, informe.noEstanEnMezzi, informe.repetidos]
      .flatMap((g) => g.ejemplos)
      .filter((i) => i.enLucia != null && i.enLucia >= STOCK_IMPOSIBLE).length;
  }, [informe]);

  return (
    <section className="space-y-4 rounded-lg border border-border p-4" aria-labelledby="informe-de-stock-lucia">
      <div>
        <h2 id="informe-de-stock-lucia" className="text-base font-semibold">Comparar el stock con Lucia</h2>
        <p className="text-sm text-muted-foreground">
          Le pregunta a Lucia el stock de todo el catalogo y lo compara con el de mezzi. Solo lee: no cambia ningun
          producto. Tarda unos minutos, porque Lucia limita las consultas.
        </p>
      </div>

      <AdminButton type="button" variant="secondary" onClick={pedir} loading={pendiente || enCurso} disabled={enCurso}>
        <GitCompareArrows className="size-4" /> {informe ? "Comparar otra vez" : "Comparar con Lucia"}
      </AdminButton>

      {enCurso ? (
        <p className="text-sm text-muted-foreground" role="status">
          Comparando con Lucia desde {fecha(estado?.empezo ?? null)}. Puedes dejar esta pagina abierta: se actualiza sola.
        </p>
      ) : null}

      {!enCurso && estado?.error ? <Alert variant="error">{estado.error}</Alert> : null}

      {!enCurso && informe ? (
        <div className="space-y-3">
          <p className="text-sm">
            Hecha el {fecha(informe.hecho)}: Lucia devolvio {numero(informe.productosDeLucia)} productos
            ({numero(informe.lineasDeLucia)} lineas en {numero(informe.paginasLeidas)} paginas).{" "}
            <span className="font-medium">{numero(informe.coinciden)} ya tienen en mezzi el stock que dice Lucia.</span>
          </p>

          {!informe.completo ? (
            <Alert variant="warning">
              No se alcanzo a leer todo el catalogo de Lucia. Lo que aparece como «Lucia no lo devolvio» puede estar
              en la parte que falto.
            </Alert>
          ) : null}

          {sospechosos > 0 ? (
            <Alert variant="warning">
              Lucia reporta un stock imposible para {numero(sospechosos)} productos. Suele ser
              un kit. Revisalos antes de encender la sincronizacion: ese numero llegaria a mezzi.
            </Alert>
          ) : null}

          <div className="space-y-1">
            <label htmlFor="buscar-en-el-cruce" className="text-sm font-medium">Buscar un codigo o un producto</label>
            <input id="buscar-en-el-cruce" type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)}
              placeholder="2821, karseell…"
              className="w-full max-w-sm rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          </div>

          <GrupoDelCruce titulo="Con otro stock" ayuda="cambiarian al sincronizar" grupo={informe.distintos} buscado={buscado} />
          <GrupoDelCruce titulo="Lucia no los devolvio" ayuda="estan en mezzi con codigo, pero Lucia no mando su stock"
            grupo={informe.sinStockEnLucia} buscado={buscado} />
          <GrupoDelCruce titulo="No estan en mezzi" ayuda="codigos de Lucia que no son de ningun producto"
            grupo={informe.noEstanEnMezzi} buscado={buscado} />
          <GrupoDelCruce titulo="Sin codigo" ayuda="productos de mezzi que no se pueden cruzar"
            grupo={informe.sinCodigo} buscado={buscado} />
          <GrupoDelCruce titulo="Repetidos en Lucia" ayuda="el mismo codigo y sede con cantidades distintas"
            grupo={informe.repetidos} buscado={buscado} />

          <p className="text-xs text-muted-foreground">
            Esta comparacion se guarda solo hasta que el servidor se reinicie.
          </p>
        </div>
      ) : null}
    </section>
  );
}
