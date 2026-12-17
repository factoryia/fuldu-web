"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RefreshCw, ShoppingBag } from "lucide-react";

import { existenciasDelProductoAction } from "@/lib/actions/ubicaciones";
import { formatNumero } from "@/lib/format";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Drawer } from "@/components/ui/drawer";
import { Spinner } from "@/components/ui/spinner";
import { StatusBadge } from "@/components/ui/status-badge";
import { TablaPorUbicacion } from "@/components/admin/inventario/tabla-por-ubicacion";
import type { ExistenciaEnUbicacion, ExistenciasDelProducto, Product } from "@/types";

/** Lo comercial del producto, con la misma regla que la tienda y el chat (Product.seOfrece + la politica). */
export type Comercial = { tono: "published" | "out" | "neutral"; texto: string; detalle: string };

export function estadoComercial(p: Product, sinControlSeVende: boolean): Comercial {
  if (!p.published) return { tono: "neutral", texto: "No publicado", detalle: "No se muestra ni se vende." };
  if (!p.available) return { tono: "neutral", texto: "No disponible", detalle: "Esta publicado pero marcado como no disponible." };
  if (p.priceCents <= 0) return { tono: "neutral", texto: "Sin precio", detalle: "No se vende hasta tener precio." };
  if (p.stockQuantity == null) {
    return sinControlSeVende
      ? { tono: "published", texto: "Disponible", detalle: "Sin control de existencias: se vende sin contar unidades." }
      : { tono: "out", texto: "Agotado", detalle: "Sin control de existencias: no se vende hasta registrarle unidades." };
  }
  if (p.stockQuantity <= 0) return { tono: "out", texto: "Agotado", detalle: "No tiene unidades para vender en linea." };
  return { tono: "published", texto: "Disponible", detalle: `${formatNumero(p.stockQuantity)} unidades para vender en linea.` };
}

/**
 * El detalle de existencias de un producto: cuanto hay en cada ubicacion (todas las del negocio, tambien las que
 * estan en cero o nunca tuvieron registro), el total fisico, lo que se vende en linea y si hoy se puede vender.
 *
 * Una sola lectura (GET .../products/{id}/locations): las ubicaciones con lo de este producto en una consulta.
 * Los nombres salen del negocio, nunca del codigo.
 */
export function DetalleDeExistencias({
  businessId,
  producto,
  conUbicaciones,
  sinControlSeVende,
  onClose,
  onRegistrar,
}: {
  businessId: string;
  producto: Product;
  /** Si el negocio lleva el stock por ubicacion (Fase 3). */
  conUbicaciones: boolean;
  sinControlSeVende: boolean;
  onClose: () => void;
  /** Abrir el registro de una entrada, salida o conteo; sin pasarlo no se ofrece. */
  onRegistrar?: () => void;
}) {
  const [datos, setDatos] = useState<ExistenciasDelProducto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    const r = await existenciasDelProductoAction(businessId, producto.id);
    setCargando(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setDatos(r.valor);
  }, [businessId, producto.id]);

  useEffect(() => {
    // La lectura se pide al abrir; el estado lo actualiza la respuesta (no hay nada que sincronizar en el render).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar();
  }, [cargar]);

  const comercial = estadoComercial(producto, sinControlSeVende);
  const sinControl = producto.stockQuantity == null;

  return (
    <Drawer
      open
      onClose={onClose}
      title="Existencias del producto"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            href={`/admin/inventario/movimientos?producto=${producto.id}`}
            className="inline-flex h-10 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent"
          >
            Movimientos
          </Link>
          <Link
            href={`/admin/productos/${producto.id}`}
            className="inline-flex h-10 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent"
          >
            Ver ficha
          </Link>
          {onRegistrar && (
            <AdminButton onClick={onRegistrar}>{sinControl ? "Empezar a llevar" : "Registrar"}</AdminButton>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            {producto.imageUrl ? (
              <Image src={producto.imageUrl} alt="" fill unoptimized className="object-cover" />
            ) : (
              <ShoppingBag className="absolute inset-0 m-auto size-5 text-subtle" aria-hidden />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium leading-snug">{producto.title}</p>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">{producto.sku || "Sin referencia"}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <StatusBadge tone={comercial.tono} label={comercial.texto} />
              <StatusBadge
                tone="neutral"
                label={
                  producto.kitKind
                    ? "Unidades calculadas"
                    : sinControl
                      ? "Sin control de existencias"
                      : "Con control de existencias"
                }
              />
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">{comercial.detalle}</p>

        {producto.kitKind ? (
          <p className="text-sm text-muted-foreground">
            Un {producto.kitKind === "COMBO" ? "combo" : "kit"} no tiene existencias propias: sus unidades salen de las
            de sus componentes, sede por sede, y no se suman al inventario fisico. Sus componentes y lo que se arma en
            cada sede estan en{" "}
            <Link href={`/admin/productos/${producto.id}`} className="font-medium underline-offset-2 hover:underline">
              su ficha
            </Link>
            .
          </p>
        ) : cargando && !datos ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
            <Spinner />
            Cargando existencias…
          </div>
        ) : error ? (
          <Alert variant="error" title="No se pudieron leer las existencias">
            <span>{error} </span>
            <button
              type="button"
              onClick={() => void cargar()}
              className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
            >
              <RefreshCw className="size-3.5" aria-hidden />
              Reintentar
            </button>
          </Alert>
        ) : datos ? (
          <Existencias producto={producto} datos={datos} conUbicaciones={conUbicaciones} />
        ) : null}
      </div>
    </Drawer>
  );
}

function Existencias({
  producto,
  datos,
  conUbicaciones,
}: {
  producto: Product;
  datos: ExistenciasDelProducto;
  conUbicaciones: boolean;
}) {
  const activas = datos.ubicaciones.filter((u) => u.activa);
  // Una ubicacion desactivada queda sin existencias; si alguna tuviera, se muestra para no esconder unidades.
  const inactivasConUnidades = datos.ubicaciones.filter((u) => !u.activa && u.cantidad !== 0);
  const filas = [...activas, ...inactivasConUnidades];
  const fisico = activas.reduce((s, u) => s + u.cantidad, 0);
  const enLinea = activas.filter((u) => u.vendeEnLinea).reduce((s, u) => s + u.cantidad, 0);
  const vendible = producto.stockQuantity;
  const lucia = datos.sedesDeLucia;

  if (!conUbicaciones || filas.length === 0) {
    return (
      <div className="space-y-4">
        <Cifras fisico={vendible} enLinea={vendible} />
        {lucia.length > 0 ? (
          <div>
            <p className="mb-2 text-sm font-medium">Por sede, segun Lucia</p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {lucia.map((s) => (
                <li key={s.codigo} className="flex items-center justify-between px-4 py-2 text-sm">
                  <span className="font-mono text-xs">{s.codigo}</span>
                  <span className="font-medium tabular-nums">{formatNumero(s.cantidad)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
            Este negocio no lleva sus existencias por sede o ubicacion: el stock es uno solo. Las ubicaciones se
            activan en Inventario &gt; Ubicaciones.
          </p>
        )}
      </div>
    );
  }

  // Con ubicaciones, lo vendible en linea es la suma de las activas que venden en linea; si no cuadra, se dice.
  const cuadra = vendible == null || vendible === enLinea;
  // Sin control y sin ningun registro: no hay existencias que sumar (no es un total contado de 0).
  const sinNada = sinControlYVacio(producto, filas);
  return (
    <div className="space-y-4">
      <Cifras fisico={sinNada ? null : fisico} enLinea={vendible} />
      <TablaPorUbicacion titulo={producto.title} filas={filas} total={sinNada ? null : fisico} />
      {!cuadra && (
        <Alert variant="warning" title="Las cifras no cuadran">
          Lo vendible en linea ({formatNumero(vendible ?? 0)}) no es la suma de las ubicaciones que venden en linea (
          {formatNumero(enLinea)}). Registra un conteo para corregirlo.
        </Alert>
      )}
    </div>
  );
}

/** Sin control y sin ninguna fila: no hay existencias que sumar (no es un total de 0 contado). */
function sinControlYVacio(p: Product, filas: ExistenciaEnUbicacion[]) {
  return p.stockQuantity == null && filas.every((u) => u.registrada === false);
}

function Cifras({ fisico, enLinea }: { fisico: number | null; enLinea: number | null }) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="rounded-xl border border-border px-4 py-3">
        <dt className="text-xs text-muted-foreground">Existencias totales</dt>
        <dd className="mt-1 text-xl font-semibold tabular-nums">{fisico == null ? "—" : formatNumero(fisico)}</dd>
      </div>
      <div className="rounded-xl border border-border px-4 py-3">
        <dt className="text-xs text-muted-foreground">Para vender en linea</dt>
        <dd className="mt-1 text-xl font-semibold tabular-nums">{enLinea == null ? "—" : formatNumero(enLinea)}</dd>
      </div>
    </dl>
  );
}
