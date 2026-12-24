"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Boxes, FileSpreadsheet, RefreshCw, Settings2, ShoppingBag } from "lucide-react";

import { estadoDeInventarioAction } from "@/lib/actions/inventario";
import { existenciasDelProductoAction } from "@/lib/actions/ubicaciones";
import type { FiltroDeCatalogo } from "@/lib/api";
import { formatNumero } from "@/lib/format";
import { estadoDeStock, POCAS_UNIDADES } from "@/lib/productos-ficha";
import { cn } from "@/lib/utils";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader, AdminToolbar } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { AjustesDeInventarioDialog } from "@/components/admin/inventario/ajustes-dialog";
import { EmpezarALlevarDialog } from "@/components/admin/inventario/empezar-a-llevar-dialog";
import { NavegacionDeInventario } from "@/components/admin/inventario/navegacion";
import { DetalleDeExistencias } from "@/components/admin/inventario/detalle-de-existencias";
import { OperacionDialog, type UbicacionDeLaOperacion } from "@/components/admin/inventario/operacion-dialog";
import {
  ResumenDeInventario,
  sinControlSeVende,
  type FiltroDeStock,
} from "@/components/admin/inventario/resumen-de-inventario";
import { useCatalogoPaginado } from "@/components/admin/use-catalogo-paginado";
import { Alert } from "@/components/ui/alert";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { Spinner } from "@/components/ui/spinner";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import type { InventoryState, Product, ProductPage } from "@/types";

/**
 * Como se ve el stock de una fila: la cantidad y su estado con el aviso de ESE producto. Un producto sin control,
 * en un negocio que administra su inventario, no se vende: se dice en la fila.
 */
function Stock({ p, sinControlSeVende }: { p: Product; sinControlSeVende: boolean }) {
  // Un kit o combo no tiene existencias propias: sus unidades salen de las de sus componentes.
  if (p.kitKind) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
        {(p.stockQuantity ?? 0) > 0 ? (
          <span className="font-medium tabular-nums">{formatNumero(p.stockQuantity ?? 0)}</span>
        ) : (
          <StatusBadge tone="out" label="Agotado" />
        )}
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          Calculado ({p.kitKind === "COMBO" ? "combo" : "kit"})
        </span>
      </span>
    );
  }
  const umbral = p.lowStockThreshold ?? POCAS_UNIDADES;
  const estado = estadoDeStock(p.stockQuantity, umbral);
  if (estado === "sin-control") {
    return sinControlSeVende ? (
      <span className="text-xs text-muted-foreground">Sin control</span>
    ) : (
      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="whitespace-nowrap text-xs text-muted-foreground">Sin control</span>
        <StatusBadge tone="out" label="No se vende" className="whitespace-nowrap" />
      </span>
    );
  }
  if (estado === "agotado") return <StatusBadge tone="out" label="Agotado" />;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-medium tabular-nums">{formatNumero(p.stockQuantity ?? 0)}</span>
      {estado === "pocas" && <StatusBadge tone="low" label="Pocas" />}
    </span>
  );
}

/**
 * Tienda > Inventario.
 *
 * Las cifras de arriba (con control, sin control, agotados, pocas) filtran la
 * tabla; cada fila registra entradas, salidas y conteos (Fase 2 del
 * inventario) o, si no lleva stock, empieza a llevarlo con un conteo. Con el
 * stock en Lucia todo es de solo lectura: lo que se registrara aqui lo pisaria
 * el siguiente aviso.
 *
 * Con ubicaciones (Fase 3), registrar pregunta en cual: se lee lo que hay del
 * producto en cada una. Importar desde Excel lleva a Importaciones.
 */
export function InventarioAdmin({
  businessId,
  inicial,
  estado: estadoInicial = null,
  filtroInicial,
  puedeEditar = false,
  puedeRegistrar = false,
  conDespacho = false,
}: {
  businessId: string;
  inicial: ProductPage;
  /** Las cifras y quien manda sobre el stock; null si no se pudo leer. */
  estado?: InventoryState | null;
  filtroInicial?: FiltroDeCatalogo;
  /** IMPORT_INVENTARIO: importar desde Excel. */
  puedeEditar?: boolean;
  /** PUT_INVENTARIO: entradas, salidas, conteos y el aviso de pocas. */
  puedeRegistrar?: boolean;
  /** Si se ofrece la pestana Reglas de despacho (modulo DISPATCH y permiso). */
  conDespacho?: boolean;
}) {
  const catalogo = useCatalogoPaginado({ businessId, inicial, filtroInicial });
  const { datos, cargando, filtro } = catalogo;
  const buscando = !!filtro.q?.trim() || !!filtro.stock;
  const [estado, setEstado] = useState(estadoInicial);
  const [ajustes, setAjustes] = useState(false);
  const [empezar, setEmpezar] = useState(false);
  const [operando, setOperando] = useState<{ producto: Product; ubicaciones?: UbicacionDeLaOperacion[] } | null>(null);
  const [errorDeUbicaciones, setErrorDeUbicaciones] = useState<string | null>(null);
  /** El producto cuyo detalle de existencias por ubicacion esta abierto. */
  const [viendo, setViendo] = useState<Product | null>(null);
  const conUbicaciones = !!estado?.locationsEnabled;
  // Sin poder leer el estado no se sabe la politica: se dice "sin control" sin afirmar que se vende.
  const seVendenSinControl = estado ? sinControlSeVende(estado) : true;

  const delNegocio = estado?.source !== "LUCIA";
  const registra = puedeRegistrar && delNegocio;
  const sinControlEnPagina = datos.items.filter((p) => p.stockQuantity == null);

  /** Abre el registro; con ubicaciones, despues de leer lo que hay del producto en cada una. */
  async function registrar(p: Product) {
    setErrorDeUbicaciones(null);
    if (!conUbicaciones) {
      setOperando({ producto: p });
      return;
    }
    const r = await existenciasDelProductoAction(businessId, p.id);
    if (!r.ok) {
      setErrorDeUbicaciones(r.message);
      return;
    }
    const activas = r.valor.ubicaciones.filter((u) => u.activa);
    setOperando({ producto: p, ubicaciones: activas.map((u) => ({ id: u.ubicacionId, name: u.ubicacion, cantidad: u.cantidad })) });
  }

  /** La pagina y las cifras de nuevo: algo cambio el stock desde esta pantalla. */
  function recargar() {
    catalogo.recargar();
    if (!estado) return;
    void estadoDeInventarioAction(businessId).then((r) => {
      if (r.ok) setEstado(r.valor);
    });
  }

  return (
    <AdminScroll>
      {ajustes && estado && (
        <AjustesDeInventarioDialog
          businessId={businessId}
          umbral={estado.lowStockThreshold}
          soloConExistencias={estado.stockControl ?? false}
          consultaConAsesor={estado.agentStockCheckMax ?? null}
          porSuInventario={(estado.locationsEnabled ?? false) || estado.source === "LUCIA"}
          onClose={() => setAjustes(false)}
          onGuardado={(e) => {
            setEstado(e);
            catalogo.recargar();
          }}
        />
      )}
      {empezar && (
        <EmpezarALlevarDialog
          businessId={businessId}
          productos={sinControlEnPagina}
          onClose={() => setEmpezar(false)}
          onHecho={() => recargar()}
        />
      )}
      {viendo && (
        <DetalleDeExistencias
          businessId={businessId}
          producto={viendo}
          conUbicaciones={conUbicaciones}
          sinControlSeVende={seVendenSinControl}
          onClose={() => setViendo(null)}
          onRegistrar={
            registra
              ? () => {
                  const p = viendo;
                  setViendo(null);
                  void registrar(p);
                }
              : undefined
          }
        />
      )}
      {operando && (
        <OperacionDialog
          businessId={businessId}
          producto={operando.producto}
          ubicaciones={operando.ubicaciones}
          onClose={() => setOperando(null)}
          onCambio={() => recargar()}
        />
      )}
      <AdminPageHeader
        title="Inventario"
        description={
          delNegocio
            ? "Cuanto hay de cada producto. Registra entradas, salidas y conteos; las ventas descuentan solas."
            : "Cuanto hay de cada producto, segun Lucia."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {registra && estado && (
              <AdminButton variant="secondary" onClick={() => setAjustes(true)}>
                <Settings2 className="size-4" aria-hidden />
                Ajustes
              </AdminButton>
            )}
            {puedeEditar && delNegocio ? (
              <Link
                href="/admin/inventario/importaciones"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium hover:bg-accent"
              >
                <FileSpreadsheet className="size-4" aria-hidden />
                Importar desde Excel
              </Link>
            ) : null}
          </div>
        }
        toolbar={
          <AdminToolbar>
            <SearchInput
              placeholder="Buscar producto"
              className="w-full sm:max-w-xs"
              value={filtro.q ?? ""}
              onChange={(e) => catalogo.filtrar({ q: e.target.value }, { esperar: true })}
            />
            {registra && filtro.stock === "sin-control" && sinControlEnPagina.length > 0 && (
              <AdminButton variant="secondary" onClick={() => setEmpezar(true)}>
                Contar los de esta pagina
              </AdminButton>
            )}
          </AdminToolbar>
        }
      />

      <NavegacionDeInventario actual="/admin/inventario" conDespacho={conDespacho} />

      {errorDeUbicaciones && (
        <Alert variant="error" className="mt-4">
          {errorDeUbicaciones}
        </Alert>
      )}

      {!delNegocio && (
        <Alert variant="info" className="mt-6" title="El stock lo actualiza Lucia">
          Cada vez que cambia en Lucia, aqui se reemplaza. Registra entradas, salidas y conteos en Lucia: lo que
          se escribiera aqui se perderia con el siguiente aviso.
        </Alert>
      )}

      {estado && (
        <ResumenDeInventario
          estado={estado}
          activo={filtro.stock}
          onFiltrar={(stock) => catalogo.filtrar({ stock: stock as FiltroDeStock | undefined })}
        />
      )}

      {catalogo.error && (
        <Alert variant="error" className="mt-6" title="No se pudo cargar el inventario">
          <span>{catalogo.error} </span>
          <button
            type="button"
            onClick={catalogo.recargar}
            className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Reintentar
          </button>
        </Alert>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {cargando ? "Cargando inventario" : ""}
      </p>

      {datos.total === 0 && !cargando ? (
        buscando ? (
          <AdminEmptyState
            icon={Boxes}
            title="Sin resultados"
            description="Ningun producto coincide con la busqueda o el filtro."
          />
        ) : (
          <AdminEmptyState
            icon={Boxes}
            title="Sin inventario"
            description="Agrega productos al catalogo para ver su disponibilidad aqui."
            action={
              <Link href="/admin/productos/nuevo">
                <span className="inline-flex h-10 items-center rounded-full bg-primary-solid px-4 text-sm font-medium text-primary-foreground">
                  Agregar producto
                </span>
              </Link>
            }
          />
        )
      ) : (
        <div className="relative mt-6 overflow-hidden rounded-xl border border-border bg-background" aria-busy={cargando}>
          <div className={cn("transition-opacity duration-150", cargando && "pointer-events-none opacity-50")}>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Producto</TableHeaderCell>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell>{conUbicaciones ? "Vendible en linea" : "Stock"}</TableHeaderCell>
                  <TableHeaderCell>Aviso</TableHeaderCell>
                  <TableHeaderCell>Publicado</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    <span className="sr-only">Acciones</span>
                  </TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {datos.items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setViendo(p)}
                        className="flex items-center gap-3 text-left hover:opacity-80"
                        aria-label={`Ver existencias de ${p.title}`}
                      >
                        <div className="relative size-8 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                          {p.imageUrl ? (
                            <Image src={p.imageUrl} alt="" fill unoptimized className="object-cover" />
                          ) : (
                            <ShoppingBag className="absolute inset-0 m-auto size-3.5 text-subtle" aria-hidden />
                          )}
                        </div>
                        <span className="font-medium">{p.title}</span>
                      </button>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.sku}</TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setViendo(p)}
                        className="rounded-md text-left hover:opacity-80"
                        aria-label={`Existencias por ubicacion de ${p.title}`}
                      >
                        <Stock p={p} sinControlSeVende={seVendenSinControl} />
                      </button>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {p.stockQuantity == null || p.kitKind ? "—" : `≤ ${formatNumero(p.lowStockThreshold ?? POCAS_UNIDADES)}`}
                    </TableCell>
                    <TableCell>{p.published ? "Si" : "No"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {registra && !p.kitKind && (
                          <AdminButton
                            variant="ghost"
                            size="sm"
                            onClick={() => void registrar(p)}
                            aria-label={
                              p.stockQuantity == null
                                ? `Empezar a llevar el stock de ${p.title}`
                                : `Registrar movimiento de ${p.title}`
                            }
                          >
                            {p.stockQuantity == null ? "Empezar a llevar" : "Registrar"}
                          </AdminButton>
                        )}
                        <Link
                          href={`/admin/inventario/movimientos?producto=${p.id}`}
                          className="inline-flex h-8 items-center rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                          aria-label={`Movimientos de ${p.title}`}
                        >
                          Movimientos
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="px-4 pb-4">
            <div className="flex h-5 items-center justify-end pt-2 text-xs text-muted-foreground">
              {cargando && (
                <span className="inline-flex items-center gap-1.5" aria-hidden>
                  <Spinner />
                  Cargando…
                </span>
              )}
            </div>
            <Pagination
              page={catalogo.page + 1}
              totalPages={Math.max(1, Math.ceil(datos.total / catalogo.size))}
              pageSize={catalogo.size}
              onPageChange={(p) => catalogo.irAPagina(p - 1)}
              onPageSizeChange={catalogo.cambiarTamano}
            />
          </div>
        </div>
      )}
    </AdminScroll>
  );
}
