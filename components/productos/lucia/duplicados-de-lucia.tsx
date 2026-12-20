"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Copy } from "lucide-react";

import {
  duplicadosLuciaAction,
  noEsDuplicadoLuciaAction,
  revisarUnionLuciaAction,
  unirDuplicadoLuciaAction,
} from "@/lib/actions/catalogo-lucia";
import {
  MUY_PARECIDO,
  porcentaje,
  porUbicacion,
  type DuplicadosLucia,
  type FotoDelCreadoLucia,
  type ProductoDuplicadoLucia,
  type RevisionUnionLucia,
  type SugerenciaDuplicadoLucia,
} from "@/lib/catalogo-lucia";
import { formatCop } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";

/** Una de las que ofrece el selector de la paginacion (6, 12, 24, 48). */
const POR_PAGINA = 24;

function Ficha({ p }: { p: ProductoDuplicadoLucia }) {
  return (
    <p className="text-xs text-muted-foreground">
      SKU {p.sku}
      {p.marca ? ` · ${p.marca}` : ""} · {formatCop(p.precioCentavos)} · {p.publicado ? "publicado" : "sin publicar"} ·{" "}
      {p.conFoto ? "con foto" : "sin foto"} ·{" "}
      <Link className="underline" href={`/admin/productos/${p.id}`} target="_blank">
        ver
      </Link>
    </p>
  );
}

/** "1 fila" / "3 filas" */
function cuantos(n: number, uno: string, varios: string): string {
  return `${n.toLocaleString("es-CO")} ${n === 1 ? uno : varios}`;
}

const DESTINO: Record<FotoDelCreadoLucia["destino"], string> = {
  SE_AGREGA: "se agrega",
  YA_ESTA: "ya estaba",
  REPETIDA: "repetida",
};

/** Una foto pequena, para comparar a ojo: el nombre no muestra el tono ni el empaque. */
function Miniatura({ url, etiqueta }: { url: string | null; etiqueta?: string }) {
  return (
    <figure className="w-16 space-y-0.5">
      <div className="relative size-16 overflow-hidden rounded border border-border bg-background">
        {url ? (
          <Image src={url} alt="" fill unoptimized className="object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-[10px] text-muted-foreground">sin vista</span>
        )}
      </div>
      {etiqueta && <figcaption className="text-center text-[10px] text-muted-foreground">{etiqueta}</figcaption>}
    </figure>
  );
}

/** Las fotos de los dos, lado a lado; si se puede unir, con lo que pasa con cada una del creado. */
function FotosDeLaUnion({ revision, creado, existente }: { revision: RevisionUnionLucia; creado: string; existente: string }) {
  const { delExistente, delCreado } = revision.fotos;
  const conDestino = revision.sePuedeUnir;
  if (delExistente.length === 0 && delCreado.length === 0) return null;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="space-y-1">
        <p className="font-medium">
          Fotos de &quot;{existente}&quot;{conDestino ? " (no cambian)" : ""}
        </p>
        <div className="flex flex-wrap gap-1">
          {delExistente.length === 0 ? (
            <span className="text-muted-foreground">Sin fotos.</span>
          ) : (
            delExistente.map((f, i) => <Miniatura key={f.clave} url={f.url} etiqueta={i === 0 ? "principal" : undefined} />)
          )}
        </div>
      </div>
      <div className="space-y-1">
        <p className="font-medium">Fotos de &quot;{creado}&quot;</p>
        <div className="flex flex-wrap gap-1">
          {delCreado.length === 0 ? (
            <span className="text-muted-foreground">Sin fotos.</span>
          ) : (
            delCreado.map((f) => (
              <Miniatura key={f.clave} url={f.url} etiqueta={conDestino ? DESTINO[f.destino] : undefined} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Lo que dijo el backend al revisar la union, antes de confirmar: si no se
 * puede, por que (sin boton de unir); si se puede, que se queda, que queda como
 * registro historico, que pasa con las fotos y con el inventario.
 */
function RevisionDeUnion({
  revision,
  creado,
  existente,
  trabajando,
  onUnir,
  onCancelar,
}: {
  revision: RevisionUnionLucia;
  creado: string;
  existente: string;
  trabajando: boolean;
  onUnir: () => void;
  onCancelar: () => void;
}) {
  const fotos = <FotosDeLaUnion revision={revision} creado={creado} existente={existente} />;
  const variantes = revision.variantesEnLucia.length > 0 && (
    <p>
      Lucia tiene {revision.variantesEnLucia.length} variantes mas de este producto (
      {revision.variantesEnLucia.slice(0, 8).join(", ")}
      {revision.variantesEnLucia.length > 8 ? "..." : ""}).
    </p>
  );
  if (!revision.sePuedeUnir) {
    return (
      <div className="space-y-2 rounded-md bg-muted p-2 text-xs" role="alert">
        <p className="font-medium">No se puede unir todavia. Nada cambio:</p>
        <ul className="list-disc space-y-1 pl-4">
          {revision.bloqueos.map((b) => (
            <li key={b.motivo + b.mensaje}>{b.mensaje}</li>
          ))}
        </ul>
        {fotos}
        <Button size="sm" variant="ghost" onClick={onCancelar}>
          Cerrar
        </Button>
      </div>
    );
  }
  const pasan = revision.unidadesQuePasan;
  const historia = revision.creado;
  return (
    <div className="space-y-2 rounded-md bg-muted p-2 text-xs">
      <p>
        <span className="font-medium">Se queda &quot;{existente}&quot;</span>, con el vinculo de Lucia. &quot;{creado}&quot; sale
        del catalogo y queda como registro historico de la union: sin publicar, sin stock, con su SKU liberado y con su
        historia ({cuantos(historia.movimientos, "movimiento de inventario", "movimientos de inventario")},{" "}
        {cuantos(historia.filasDeImportacion, "fila de importacion de Lucia", "filas de importacion de Lucia")}). No se
        deshace desde aqui.
      </p>
      {pasan > 0 ? (
        <p className="font-medium">
          Pasan {pasan.toLocaleString("es-CO")} unidades de inventario a &quot;{existente}&quot; ({porUbicacion(revision.traslado)}),
          a la misma ubicacion y con su movimiento en el historial de los dos productos.
        </p>
      ) : (
        <p>No pasan unidades de inventario.</p>
      )}
      {fotos}
      {(revision.fotos.delExistente.length > 0 || revision.fotos.delCreado.length > 0) && (
        <p className="text-muted-foreground">
          Compara las fotos antes de confirmar: el nombre no siempre dice el tono, el tamano o el empaque.
        </p>
      )}
      {variantes}
      {revision.avisos.length > 0 && (
        <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
          {revision.avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={onUnir} disabled={trabajando}>
          {trabajando ? "Uniendo..." : pasan > 0 ? `Unir y pasar ${pasan.toLocaleString("es-CO")} unidades` : "Unir"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancelar} disabled={trabajando}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

/**
 * Posibles duplicados (V242): productos que creo la sincronizacion con Lucia,
 * sin publicar, que se parecen a uno que ya estaba. "Es este" primero revisa
 * la union en el backend (H9: inventario, fotos, pedidos, datos comerciales,
 * que los nombres digan lo mismo) y solo ofrece unir si es seguro; al unir
 * manda la huella de esa revision, y si algo cambio el backend no une. El
 * creado no se borra: queda como registro historico. "Es otro producto" lo
 * deja y no lo vuelve a sugerir. Nada se une solo.
 */
export function DuplicadosDeLucia({ businessId, inicial }: { businessId: string; inicial: DuplicadosLucia }) {
  const [datos, setDatos] = useState(inicial);
  const [pagina, setPagina] = useState(0);
  const [tamano, setTamano] = useState(inicial.sugerencias.tamano || POR_PAGINA);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  /** "Es este" muestra la revision del backend antes de confirmar: no se deshace desde aqui. */
  const [confirmando, setConfirmando] = useState<{
    creado: string;
    existente: string;
    revision: RevisionUnionLucia;
  } | null>(null);
  const [trabajando, startTrabajo] = useTransition();

  function cargar(p: number, t: number = tamano) {
    startTrabajo(async () => {
      const r = await duplicadosLuciaAction(businessId, p, t);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      // Al resolver el ultimo de una pagina, la anterior.
      if (r.valor.sugerencias.elementos.length === 0 && p > 0) {
        const previa = await duplicadosLuciaAction(businessId, p - 1, t);
        if (previa.ok) {
          setDatos(previa.valor);
          setPagina(p - 1);
        }
        return;
      }
      setDatos(r.valor);
      setPagina(p);
    });
  }

  function revisar(s: SugerenciaDuplicadoLucia, existente: ProductoDuplicadoLucia) {
    startTrabajo(async () => {
      setError(null);
      setAviso(null);
      setConfirmando(null);
      const r = await revisarUnionLuciaAction(businessId, s.creado.id, existente.id);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setConfirmando({ creado: s.creado.id, existente: existente.id, revision: r.valor });
    });
  }

  function unir(s: SugerenciaDuplicadoLucia, existente: ProductoDuplicadoLucia, revision: RevisionUnionLucia) {
    startTrabajo(async () => {
      setError(null);
      setAviso(null);
      const r = await unirDuplicadoLuciaAction(businessId, s.creado.id, existente.id, revision.huella);
      setConfirmando(null);
      if (!r.ok) {
        // Rechazada (bloqueada o cambio desde la revision): nada se unio y la lista sigue igual.
        setError(r.message);
        return;
      }
      const pasaron = r.valor.unidadesQuePasaron;
      const fotos = r.valor.fotosAgregadas;
      setAviso(
        r.valor.repetida
          ? `"${existente.titulo}" ya estaba vinculado con Lucia (id ${s.luciaId}): no se hizo nada otra vez.`
          : `"${existente.titulo}" queda vinculado con Lucia (id ${s.luciaId}) y "${s.creado.titulo}" quedo como` +
              " registro historico." +
              (pasaron > 0
                ? ` Pasaron ${pasaron.toLocaleString("es-CO")} unidades de inventario (${porUbicacion(revision.traslado)}).`
                : "") +
              (fotos > 0 ? ` ${fotos === 1 ? "Se agrego 1 foto" : `Se agregaron ${fotos} fotos`}.` : ""),
      );
      cargar(pagina);
    });
  }

  function esOtro(s: SugerenciaDuplicadoLucia) {
    startTrabajo(async () => {
      setError(null);
      setAviso(null);
      const r = await noEsDuplicadoLuciaAction(businessId, s.creado.id);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      cargar(pagina);
    });
  }

  const total = datos.sugerencias.total;
  if (total === 0 && !aviso && !error) return null;
  const paginas = Math.max(1, Math.ceil(total / tamano));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Copy className="size-4" aria-hidden />
          Posibles duplicados
        </CardTitle>
        <CardDescription>
          La sincronizacion creo productos sin publicar que se parecen a uno que ya tenias. Si es exactamente el mismo
          articulo, eligelo: el que ya estaba se queda con el vinculo de Lucia, con su foto, descripcion, precio y
          promociones, y recibe las fotos del creado; el creado sale del catalogo y queda como registro historico. Antes
          de unir se revisa el inventario, las fotos y los nombres: si el creado tiene unidades y el otro no lleva
          inventario, pasan con su movimiento; si los dos tienen, no se suman y no se une. Si es otro producto, marcalo y
          no vuelve a salir aqui.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <Alert variant="error">{error}</Alert>}
        {aviso && <Alert variant="success">{aviso}</Alert>}
        {!datos.puedeUnir && (
          <Alert variant="warning">
            Unir saca el producto creado del catalogo: necesitas el permiso de eliminar productos.
          </Alert>
        )}
        <p className="text-sm">
          {total.toLocaleString("es-CO")} por revisar: {datos.muyParecidos.toLocaleString("es-CO")} muy parecidos y{" "}
          {datos.parecidos.toLocaleString("es-CO")} parecidos.{" "}
          <span className="text-muted-foreground">
            Un tono, tamano o presentacion de Lucia no se une con un producto de fuldu que no lo dice: puede ser una
            variante. Esos quedan para cuando fuldu maneje variantes.
          </span>
        </p>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {datos.sugerencias.elementos.map((s) => (
            <li key={s.creado.id} className="space-y-3 p-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Creado desde Lucia · id {s.luciaId}
                    {s.luciaCodigo ? ` · codigo ${s.luciaCodigo}` : ""}
                  </p>
                  <p className="font-medium break-words">{s.creado.titulo}</p>
                  <Ficha p={s.creado} />
                </div>
                <Button size="sm" variant="outline" onClick={() => esOtro(s)} disabled={trabajando}>
                  Es otro producto
                </Button>
              </div>
              <ul className="space-y-2 border-l-2 border-border pl-3">
                {s.parecidos.map(({ producto, similitud }) => {
                  const pide =
                    confirmando?.creado === s.creado.id && confirmando.existente === producto.id;
                  return (
                    <li key={producto.id} className="space-y-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="break-words">
                            <Badge variant={similitud >= MUY_PARECIDO ? "success" : "warning"} className="mr-2">
                              {porcentaje(similitud)}
                            </Badge>
                            {producto.titulo}
                          </p>
                          <Ficha p={producto} />
                        </div>
                        {!pide && (
                          <Button
                            size="sm"
                            onClick={() => revisar(s, producto)}
                            disabled={trabajando || !datos.puedeUnir}
                          >
                            Es este
                          </Button>
                        )}
                      </div>
                      {pide && confirmando && (
                        <RevisionDeUnion
                          revision={confirmando.revision}
                          creado={s.creado.titulo}
                          existente={producto.titulo}
                          trabajando={trabajando}
                          onUnir={() => unir(s, producto, confirmando.revision)}
                          onCancelar={() => setConfirmando(null)}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        {paginas > 1 && (
          <Pagination
            page={pagina + 1}
            totalPages={paginas}
            pageSize={tamano}
            onPageChange={(p) => cargar(p - 1)}
            onPageSizeChange={(t) => {
              setTamano(t);
              cargar(0, t);
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
