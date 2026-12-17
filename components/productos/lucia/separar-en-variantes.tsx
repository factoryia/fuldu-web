"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import { revisarSeparacionLuciaAction, separarVariantesLuciaAction } from "@/lib/actions/catalogo-lucia";
import { nuevaClave } from "@/lib/conciliacion-lucia";
import { formatCop } from "@/lib/format";
import {
  TIPOS_DE_ATRIBUTO,
  existenciasEnLinea,
  separacionDesde,
  type AccionDeVariante,
  type DestinoDelGenerico,
  type PropuestaDeSeparacion,
  type RevisionDeSeparacion,
  type Separacion,
  type TipoDeAtributo,
} from "@/lib/variantes-lucia";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import {
  InsigniaDeEstado,
  LoQueDiceLaRevision,
  Motivo,
} from "@/components/productos/lucia/revision-de-conciliacion";

export interface PermisosDeVariantes {
  /** PUT_PRODUCTOS: separar (agrupa, vincula, retira el generico). */
  separar: boolean;
  /** POST_PRODUCTOS: crear variantes nuevas. */
  crear: boolean;
  /** PUT_INVENTARIO: repartir unidades del generico. */
  repartir: boolean;
}

interface Linea {
  empresa: string;
  luciaId: number;
  nombre: string;
  codigo: string | null;
  codigoUnico: boolean;
  incluir: boolean;
  accion: AccionDeVariante;
  producto: string | null;
  productoTitulo: string | null;
  tipo: TipoDeAtributo;
  nombreDelAtributo: string;
  valor: string;
}

function lineasDe(p: PropuestaDeSeparacion, puedeCrear: boolean): Linea[] {
  return p.variantes.map((v) => {
    const asociable = v.asociable?.candidato ?? null;
    return {
      empresa: v.referencia.empresa,
      luciaId: v.referencia.luciaId,
      nombre: v.referencia.nombre ?? `Referencia ${v.referencia.luciaId}`,
      codigo: v.referencia.codigo,
      codigoUnico: v.referencia.codigoUnico,
      // Una referencia que ya tiene vinculo no se separa desde aqui.
      incluir: v.estado !== null && (asociable !== null || puedeCrear),
      accion: asociable ? "ASOCIAR" : "CREAR",
      producto: asociable?.productId ?? null,
      productoTitulo: asociable?.titulo ?? null,
      tipo: v.tipo,
      nombreDelAtributo: "",
      valor: v.valor,
    };
  });
}

/**
 * Separar un generico ("Base Extra Cobertura Anyeluz") en las referencias de
 * Lucia de cada tono o talla. Cada variante es un producto con su SKU, precio,
 * stock y vinculo: se crea (con la ficha y las fotos del generico, nombre y
 * precio de Lucia) o se asocia el producto que ya existe. El generico sale de la
 * venta con sus unidades, que no se mueven; o, sin unidades, queda como una de
 * las variantes si quien administra lo dice. Siempre con la vista previa del
 * backend y su huella.
 */
export function SepararEnVariantes({
  businessId,
  propuesta,
  permisos,
  onHecho,
  onCerrar,
}: {
  businessId: string;
  propuesta: PropuestaDeSeparacion;
  permisos: PermisosDeVariantes;
  onHecho: (mensaje: string) => void;
  onCerrar: () => void;
}) {
  const g = propuesta.generico!;
  const [lineas, setLineas] = useState<Linea[]>(() => lineasDe(propuesta, permisos.crear));
  const [destino, setDestino] = useState<DestinoDelGenerico>("RETIRAR");
  const [suya, setSuya] = useState<number | null>(null);
  const [publicar, setPublicar] = useState(g.publicado);
  const [revision, setRevision] = useState<{ datos: RevisionDeSeparacion; pedido: Separacion; clave: string } | null>(
    null,
  );
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [revisando, startRevision] = useTransition();
  const [confirmando, startConfirmacion] = useTransition();
  const trabajando = revisando || confirmando;
  const unidades = propuesta.existencias.reduce((n, e) => n + e.unidades, 0);

  function cambiar(i: number, parcial: Partial<Linea>) {
    setRevision(null);
    setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, ...parcial } : l)));
  }

  function revisar() {
    const pedido = separacionDesde(
      g.id,
      lineas.map((l) => ({ ...l, nombre: l.nombreDelAtributo })),
      destino,
      suya,
      publicar,
    );
    startRevision(async () => {
      setError(null);
      setRevision(null);
      const r = await revisarSeparacionLuciaAction(businessId, pedido);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setRevision({ datos: r.valor, pedido, clave: nuevaClave() });
    });
  }

  function confirmar() {
    if (!revision) return;
    const { datos, pedido, clave } = revision;
    startConfirmacion(async () => {
      setError(null);
      const r = await separarVariantesLuciaAction(businessId, { separacion: pedido, huella: datos.huella, motivo, clave });
      if (!r.ok) {
        // Bloqueada o cambio desde la vista previa: nada cambio; hay que volver a revisar.
        setError(r.message);
        setRevision(null);
        return;
      }
      onHecho(
        r.valor.escritura === "YA_HECHA"
          ? "Esa separacion ya estaba hecha: no se repitio."
          : r.valor.operacion.resumen.join(" "),
      );
    });
  }

  const incluidas = lineas.filter((l) => l.incluir).length;
  const datos = revision?.datos;
  const sePuede = datos ? datos.bloqueos.length === 0 : false;

  return (
    <div className="space-y-3 rounded-md border border-border bg-background p-3 text-sm">
      <p className="text-xs text-muted-foreground">
        Cada referencia elegida queda como una variante de &quot;{g.titulo}&quot;, con su propio codigo, precio, stock y
        vinculo de Lucia. Separar no mueve inventario
        {unidades > 0 ? ` (el generico tiene ${unidades.toLocaleString("es-CO")} unidades: ${existenciasEnLinea(propuesta.existencias)})` : ""}.
      </p>
      {!permisos.crear && (
        <Alert variant="info">Sin el permiso de crear productos solo puedes asociar productos que ya existen.</Alert>
      )}

      {lineas.length === 0 ? (
        <p className="text-xs text-muted-foreground">Lucia no tiene referencias que parezcan variantes de este producto.</p>
      ) : (
        <ul className="space-y-2">
          {lineas.map((l, i) => {
            const esElGenerico = destino === "COMO_VARIANTE" && suya === l.luciaId;
            return (
              <li key={`${l.empresa}:${l.luciaId}`} className="space-y-2 rounded-md border border-border p-2 text-xs">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={l.incluir}
                    disabled={trabajando}
                    onChange={(e) => cambiar(i, { incluir: e.target.checked })}
                    aria-label={`Incluir ${l.nombre}`}
                  />
                  <span className="min-w-0">
                    <span className="font-medium break-words">{l.nombre}</span>{" "}
                    <span className="font-mono text-muted-foreground">
                      {l.codigo ?? "(sin codigo)"}
                      {l.codigo && !l.codigoUnico ? " (repetido en Lucia)" : ""} · id {l.luciaId}
                    </span>
                  </span>
                </label>
                {l.incluir && (
                  <div className="grid gap-2 sm:grid-cols-[9rem_1fr_1fr]">
                    <SelectNative
                      aria-label={`Que distingue a ${l.nombre}`}
                      value={l.tipo}
                      className="h-9"
                      disabled={trabajando}
                      onChange={(e) => cambiar(i, { tipo: e.target.value as TipoDeAtributo })}
                    >
                      {(Object.keys(TIPOS_DE_ATRIBUTO) as TipoDeAtributo[]).map((t) => (
                        <option key={t} value={t}>
                          {TIPOS_DE_ATRIBUTO[t]}
                        </option>
                      ))}
                    </SelectNative>
                    {l.tipo === "OTRO" && (
                      <Input
                        aria-label={`Nombre del atributo de ${l.nombre}`}
                        placeholder="Nombre (Aroma, Modelo...)"
                        value={l.nombreDelAtributo}
                        maxLength={40}
                        className="h-9"
                        disabled={trabajando}
                        onChange={(e) => cambiar(i, { nombreDelAtributo: e.target.value })}
                      />
                    )}
                    <Input
                      aria-label={`Valor de ${l.nombre}`}
                      placeholder="01, M, 250 ml..."
                      value={l.valor}
                      maxLength={120}
                      className="h-9"
                      disabled={trabajando}
                      onChange={(e) => cambiar(i, { valor: e.target.value })}
                    />
                    {esElGenerico ? (
                      <p className="self-center text-muted-foreground">Es el generico.</p>
                    ) : (
                      <SelectNative
                        aria-label={`Como queda ${l.nombre}`}
                        value={l.accion}
                        className="h-9"
                        disabled={trabajando}
                        onChange={(e) => cambiar(i, { accion: e.target.value as AccionDeVariante })}
                      >
                        <option value="CREAR" disabled={!permisos.crear}>
                          Crear la variante
                        </option>
                        {l.producto && <option value="ASOCIAR">Asociar &quot;{l.productoTitulo}&quot;</option>}
                      </SelectNative>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <fieldset className="space-y-1 text-xs" disabled={trabajando}>
        <legend className="font-medium">El generico</legend>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name={`destino-${g.id}`}
            checked={destino === "RETIRAR"}
            onChange={() => {
              setRevision(null);
              setDestino("RETIRAR");
              setSuya(null);
            }}
          />
          Sale de la venta (sin publicar) y conserva fotos, unidades y pedidos
        </label>
        <label className="flex flex-wrap items-center gap-2">
          <input
            type="radio"
            name={`destino-${g.id}`}
            checked={destino === "COMO_VARIANTE"}
            disabled={unidades > 0}
            onChange={() => {
              setRevision(null);
              setDestino("COMO_VARIANTE");
            }}
          />
          Es una de las variantes:
          <SelectNative
            aria-label="Que variante es el generico"
            className="h-8 w-auto"
            value={suya ?? ""}
            disabled={destino !== "COMO_VARIANTE"}
            onChange={(e) => {
              setRevision(null);
              setSuya(e.target.value ? Number(e.target.value) : null);
            }}
          >
            <option value="">Elige</option>
            {lineas
              .filter((l) => l.incluir)
              .map((l) => (
                <option key={l.luciaId} value={l.luciaId}>
                  {l.valor || l.nombre}
                </option>
              ))}
          </SelectNative>
          {unidades > 0 && <span className="text-muted-foreground">(no: tiene unidades y no se sabe de cual son)</span>}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={publicar}
            onChange={(e) => {
              setRevision(null);
              setPublicar(e.target.checked);
            }}
          />
          Publicar las variantes nuevas (salen agotadas hasta que se cargue su stock)
        </label>
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={revisar} disabled={trabajando || incluidas < 2 || !permisos.separar}>
          {revisando ? "Revisando..." : "Revisar la separacion"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCerrar} disabled={trabajando}>
          Cerrar
        </Button>
      </div>
      {incluidas < 2 && lineas.length > 0 && (
        <p className="text-xs text-muted-foreground">Elige al menos dos referencias: un grupo tiene dos o mas variantes.</p>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {datos && (
        <div className="space-y-2 rounded-md bg-muted p-2 text-xs">
          {datos.grupo && (
            <p>
              Grupo <span className="font-mono">{datos.grupo}</span> (el mismo id que usa el catalogo de Meta).
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-1 pr-2 font-medium">Variante</th>
                  <th className="py-1 pr-2 font-medium">Producto</th>
                  <th className="py-1 pr-2 font-medium">Lucia</th>
                  <th className="py-1 pr-2 font-medium">Precio</th>
                  <th className="py-1 pr-2 font-medium">Identificacion</th>
                </tr>
              </thead>
              <tbody>
                {datos.variantes.map((v) => (
                  <tr key={v.luciaId} className="border-b border-border/60 align-top">
                    <td className="py-1 pr-2">
                      {v.atributo.nombre} {v.atributo.valor}
                    </td>
                    <td className="py-1 pr-2">
                      {v.accion === "CREAR" ? "Nueva: " : "Asociada: "}
                      {v.productId ? (
                        <Link href={`/admin/productos/${v.productId}`} target="_blank" className="underline">
                          {v.titulo}
                        </Link>
                      ) : (
                        v.titulo
                      )}{" "}
                      <span className="font-mono text-muted-foreground">{v.sku}</span>
                      {v.avisos.map((a) => (
                        <p key={a} className="text-muted-foreground">
                          {a}
                        </p>
                      ))}
                    </td>
                    <td className="py-1 pr-2 font-mono">
                      {v.codigo ?? "(sin codigo)"} · {v.luciaId}
                    </td>
                    <td className="py-1 pr-2">{v.precioCentavos === null ? "-" : formatCop(v.precioCentavos)}</td>
                    <td className="py-1 pr-2">
                      <InsigniaDeEstado estado={v.estado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <LoQueDiceLaRevision bloqueos={datos.bloqueos} avisos={datos.avisos} intacto={datos.intacto} />
          {sePuede && (
            <>
              <Motivo valor={motivo} onChange={setMotivo} disabled={trabajando} />
              <Button size="sm" onClick={confirmar} disabled={trabajando}>
                {confirmando ? "Separando..." : `Separar en ${datos.variantes.length} variantes`}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
