"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Layers,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ImportarCatalogo } from "@/components/productos/importar-catalogo";
import { VariantesDesdeExcel } from "@/components/productos/variantes-desde-excel";

import { confirmar } from "@/lib/confirmar";
import {
  borrarProductoAction,
  idsDeProductosAction,
  productosEnLoteAction,
  publicarProductoAction,
} from "@/lib/actions/productos";
import type { AccionEnLote, FiltroDeCatalogo } from "@/lib/api";
import {
  alternarUno,
  enTandas,
  podar,
  type EstadoDelEncabezado,
} from "@/lib/seleccion";
import {
  leerVistaDeProductos,
  rutaDeProductos,
  type VistaDeProductos,
} from "@/lib/admin/vista-de-productos";
import { inventarioDeProducto } from "@/lib/admin/catalogo";
import { estadoDeStock, textoDeStock } from "@/lib/productos-ficha";
import { cn } from "@/lib/utils";
import { formatCop } from "@/lib/format";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import {
  AdminPageHeader,
  AdminToolbar,
} from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { useCatalogoPaginado } from "@/components/admin/use-catalogo-paginado";
import { recordarRutaDeProductos } from "@/components/admin/use-ruta-de-productos";
import { Alert } from "@/components/ui/alert";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Spinner } from "@/components/ui/spinner";
import type { StatusTone } from "@/lib/admin/nav";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import type {
  Product,
  ProductCollection,
  ProductFacets,
  ProductPage,
} from "@/types";

/** Cuantos ids por llamada: el backend acepta 500; con 200 el progreso se mueve seguido. */
const TANDA = 200;

const VERBOS: Record<AccionEnLote, { haciendo: string; hecho: string }> = {
  PUBLICAR: { haciendo: "Publicando", hecho: "publicados" },
  OCULTAR: { haciendo: "Ocultando", hecho: "ocultados" },
  ELIMINAR: { haciendo: "Eliminando", hecho: "eliminados" },
};

const numero = (n: number) => n.toLocaleString("es-CO");

/** Hay algun filtro que recorta el catalogo (el orden no cuenta). */
function filtrando(f: FiltroDeCatalogo) {
  return Object.entries(f).some(
    ([clave, valor]) => clave !== "orden" && !!valor?.trim() && valor !== "all",
  );
}

/** El checkbox del encabezado, con su estado intermedio (que HTML solo deja poner por JS). */
function CheckboxDeTodos({
  estado,
  total,
  ocupado,
  onChange,
}: {
  estado: EstadoDelEncabezado;
  total: number;
  ocupado: boolean;
  onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = estado === "algunos";
  }, [estado]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="size-4 rounded border-input"
      checked={estado === "todos"}
      disabled={ocupado}
      onChange={onChange}
      aria-label={
        estado === "todos"
          ? "Quitar la seleccion"
          : `Seleccionar los ${total} productos del resultado`
      }
    />
  );
}

function estadoProducto(p: Product): { tone: StatusTone; label: string } {
  const inv = inventarioDeProducto(p);
  return { tone: inv.tone, label: inv.label };
}

/**
 * Tienda > Productos.
 *
 * <h3>La pagina la arma el backend</h3>
 *
 * Antes recibia el catalogo entero y filtraba, ordenaba y paginaba en el
 * navegador: con The Body Shop eran 3,6 MB en cada visita, y el 90 % URLs
 * firmadas de fotos que no se veian. Ahora llega la primera pagina con el
 * servidor y cada cambio de filtro o de pagina pide solo esa pagina
 * (`useCatalogoPaginado`). Las opciones de los filtros salen de `facetas`, que
 * describen TODO el catalogo y no solo lo visible.
 *
 * <h3>La seleccion abarca todo el resultado</h3>
 *
 * Como antes: el checkbox del encabezado marca todo lo filtrado, no solo la
 * pagina. Al no tener ya todos los ids en memoria, se piden (solo ids) al
 * marcar "todos" y al cambiar el filtro con algo marcado, para soltar lo que
 * quedo fuera.
 */
export function ProductosAdmin({
  businessId,
  inicial,
  filtroInicial = {},
  facetas,
  puedeEditar,
  puedeCrear = puedeEditar,
  puedeEliminar = puedeEditar,
  puedeImportar = puedeEditar,
  colecciones = [],
}: {
  businessId: string;
  /** La pagina que pide la direccion, con {@code filtroInicial}. */
  inicial: ProductPage;
  filtroInicial?: FiltroDeCatalogo;
  facetas: ProductFacets;
  /** PUT_PRODUCTOS: editar, publicar y ocultar. Cada una de las demas va por separado (permisos v2). */
  puedeEditar: boolean;
  /** POST_PRODUCTOS. Sin pasarlo, lo mismo que puedeEditar. */
  puedeCrear?: boolean;
  /** DELETE_PRODUCTOS. */
  puedeEliminar?: boolean;
  /** IMPORT_PRODUCTOS: CSV y variantes desde Excel. */
  puedeImportar?: boolean;
  colecciones?: ProductCollection[];
}) {
  // La seleccion sirve para publicar, ocultar o eliminar en lote.
  const puedeSeleccionar = puedeEditar || puedeEliminar;
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  // La carga masiva: estaba hecha pero en una pantalla vieja que ya no se
  // abria, y en Productos solo se podia bajar la plantilla (16 oct 2026).
  const [importando, setImportando] = useState(false);
  const [variantes, setVariantes] = useState(false);

  // La seleccion: ids de todo el resultado filtrado, se cambie o no de pagina.
  const [seleccion, setSeleccion] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [seleccionando, setSeleccionando] = useState(false);
  // Pidiendo los ids del filtro nuevo para soltar lo que quedo fuera, o
  // revisando la seleccion antes de una accion en lote.
  const [podando, setPodando] = useState(false);
  const [revisando, setRevisando] = useState(false);
  const [progreso, setProgreso] = useState<{
    accion: AccionEnLote;
    hechos: number;
    total: number;
  } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Lo que se lee despues de un await (la poda, "todos", la revision antes de
  // una accion) tiene que ser la seleccion de ese momento. La ref cambia en el
  // mismo instante que el estado: copiada en un useEffect llegaba un render
  // tarde, y un cambio de filtro justo despues de marcar no podaba nada
  // (27 oct 2026).
  const seleccionActual = useRef(seleccion);
  function cambiarSeleccion(
    cambio: (s: ReadonlySet<string>) => ReadonlySet<string>,
  ) {
    const nueva = cambio(seleccionActual.current);
    if (nueva === seleccionActual.current) return;
    seleccionActual.current = nueva;
    setSeleccion(nueva);
  }

  // El filtro con el que vale la seleccion: sube con cada cambio de filtro.
  // Una respuesta pedida con un filtro anterior ("todos", la poda, la
  // revision) no toca la seleccion: traeria productos que ya no se ven.
  const ambito = useRef(0);

  /** Al cambiar el filtro con algo marcado, se suelta lo que ya no esta en el resultado. */
  async function podarA(filtro: FiltroDeCatalogo) {
    const n = ++ambito.current;
    if (seleccionActual.current.size === 0) {
      setPodando(false);
      return;
    }
    setPodando(true);
    const r = await idsDeProductosAction(businessId, filtro);
    if (n !== ambito.current) return;
    setPodando(false);
    if (!r.ok) {
      // Sin saber que sigue en el filtro, lo seguro es no dejar nada marcado.
      cambiarSeleccion(() => new Set());
      setError(
        `No se pudo revisar la seleccion con el filtro nuevo y se quito: ${r.message}`,
      );
      return;
    }
    cambiarSeleccion((s) => podar(s, r.ids));
  }

  const searchParams = useSearchParams();
  const rutaInicial = rutaDeProductos({
    filtro: filtroInicial,
    page: inicial.page,
    size: inicial.size,
  });
  /** La direccion de lo que muestra la tabla. */
  const rutaActual = useRef(rutaInicial);

  /** Donde se esta queda en la direccion y anotado, para volver aqui despues de editar. */
  function anotarVista(vista: VistaDeProductos) {
    const ruta = rutaDeProductos(vista);
    rutaActual.current = ruta;
    window.history.replaceState(null, "", ruta);
    recordarRutaDeProductos(businessId, ruta);
  }

  const catalogo = useCatalogoPaginado({
    businessId,
    inicial,
    filtroInicial,
    alCambiarFiltro: podarA,
    alCambiarVista: anotarVista,
  });
  const { filtro, datos, cargando } = catalogo;

  // La direccion tambien cambia desde fuera: "Productos" en el menu la deja
  // limpia, y con "atras" Next vuelve a montar la pantalla con los datos de
  // cuando se entro (la primera pagina) aunque la direccion diga la 10. En los
  // dos casos manda la direccion. Se lee de window, que es la de este instante:
  // searchParams puede llegar un render tarde y solo sirve de aviso.
  useEffect(() => {
    const pedida = leerVistaDeProductos(
      new URLSearchParams(window.location.search),
    );
    if (rutaDeProductos(pedida) === rutaActual.current) {
      recordarRutaDeProductos(businessId, rutaActual.current);
      return;
    }
    void podarA(pedida.filtro);
    catalogo.irAVista(pedida);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  useEffect(
    () => () => {
      // Al salir se descarta lo que venia en camino: si se vuelve a montar, se pide de nuevo.
      rutaActual.current = rutaInicial;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const total = datos.total;
  const totalPaginas = Math.max(1, Math.ceil(total / catalogo.size));
  const sinFiltros = !filtrando(filtro);
  const catalogoVacio = sinFiltros && total === 0;

  const encabezado: EstadoDelEncabezado =
    seleccion.size === 0
      ? "ninguno"
      : total > 0 && seleccion.size >= total
        ? "todos"
        : "algunos";
  // Mientras se arma o se revisa la seleccion, no se acciona sobre ella.
  const ocupadaLaSeleccion = seleccionando || podando || revisando;

  async function alternarTodos() {
    if (encabezado === "todos") {
      cambiarSeleccion(() => new Set());
      return;
    }
    const n = ambito.current;
    setSeleccionando(true);
    const r = await idsDeProductosAction(businessId, filtro);
    setSeleccionando(false);
    // Se cambio el filtro mientras llegaban: son los de antes, no se marcan.
    if (n !== ambito.current) return;
    if (!r.ok) {
      setError(r.message);
      return;
    }
    cambiarSeleccion((s) => new Set([...s, ...r.ids]));
  }

  /**
   * Lo que de verdad va a la accion en lote: la seleccion, revisada contra
   * el resultado del filtro de ahora en el servidor. Si algo quedo fuera (o
   * ya no existe), se corrige la seleccion y no se manda nada: quien confirma
   * tiene que ver la cuenta exacta de lo que se va a tocar.
   */
  async function seleccionRevisada(): Promise<string[] | null> {
    const n = ambito.current;
    setRevisando(true);
    const r = await idsDeProductosAction(businessId, filtro);
    setRevisando(false);
    if (n !== ambito.current) return null;
    if (!r.ok) {
      setError(r.message);
      return null;
    }
    const enElFiltro = podar(seleccionActual.current, r.ids);
    if (enElFiltro !== seleccionActual.current) {
      const fuera = seleccionActual.current.size - enElFiltro.size;
      cambiarSeleccion(() => enElFiltro);
      setError(
        `${numero(fuera)} de los seleccionados ya no estan en el resultado y se quitaron de la seleccion. Revisala y vuelve a intentar.`,
      );
      return null;
    }
    return [...enElFiltro];
  }

  async function aplicarALaSeleccion(accion: AccionEnLote) {
    if (seleccionActual.current.size === 0 || progreso || ocupadaLaSeleccion)
      return;
    setError(null);
    setAviso(null);
    const ids = await seleccionRevisada();
    if (!ids || ids.length === 0) return;
    if (
      accion === "ELIMINAR" &&
      !(await confirmar({
        titulo: `¿Eliminar ${numero(ids.length)} productos?`,
        detalle: "No se puede deshacer.",
        accion: `Eliminar ${numero(ids.length)}`,
        peligro: true,
      }))
    ) {
      return;
    }
    let hechos = 0;
    let fallidos = 0;
    let falla: string | null = null;
    setProgreso({ accion, hechos: 0, total: ids.length });
    for (const tanda of enTandas(ids, TANDA)) {
      const r = await productosEnLoteAction(businessId, accion, tanda);
      if (r.error) {
        falla = r.error;
        break;
      }
      hechos += r.resultado?.hechos ?? 0;
      fallidos += r.resultado?.fallidos.length ?? 0;
      setProgreso((p) =>
        p ? { ...p, hechos: Math.min(p.total, p.hechos + tanda.length) } : p,
      );
    }
    setProgreso(null);
    cambiarSeleccion(() => new Set());
    catalogo.recargar();
    if (falla) setError(`${falla} Se alcanzaron a aplicar ${numero(hechos)}.`);
    else if (fallidos > 0)
      setError(
        `${numero(hechos)} ${VERBOS[accion].hecho}; ${numero(fallidos)} no se pudieron (ya no existen).`,
      );
    else
      setAviso(
        hechos === 0
          ? "Ya estaban asi: no habia nada que cambiar."
          : `${numero(hechos)} productos ${VERBOS[accion].hecho}.`,
      );
  }

  return (
    <AdminScroll>
      {variantes && (
        <VariantesDesdeExcel
          businessId={businessId}
          onClose={() => {
            setVariantes(false);
            router.refresh();
            catalogo.recargar();
          }}
        />
      )}
      {importando && (
        <ImportarCatalogo
          businessId={businessId}
          onClose={() => {
            setImportando(false);
            // Las facetas (marcas, categorias) vienen del servidor; la pagina, de aqui.
            router.refresh();
            catalogo.recargar();
          }}
        />
      )}
      <AdminPageHeader
        title="Productos"
        actions={
          // Con el catalogo vacio el boton va solo en el centro: arriba y en el
          // centro a la vez eran dos "Agregar producto" (ClickUp de Adriana).
          (puedeCrear || puedeImportar) && !catalogoVacio ? (
            <>
              {puedeImportar && (
              <AdminButton
                variant="secondary"
                onClick={() => setImportando(true)}
              >
                <Upload className="size-4" aria-hidden />
                Importar CSV
              </AdminButton>
              )}
              {puedeImportar && (
              <AdminButton
                variant="secondary"
                onClick={() => setVariantes(true)}
              >
                <Layers className="size-4" aria-hidden />
                Variantes desde Excel
              </AdminButton>
              )}
              {puedeImportar && (
              <Link href="/admin/productos/lucia">
                <AdminButton variant="secondary">
                  <RefreshCw className="size-4" aria-hidden />
                  Desde Lucia
                </AdminButton>
              </Link>
              )}
              {puedeCrear && (
              <Link href="/admin/productos/nuevo">
                <AdminButton>
                  <Plus className="size-4" aria-hidden />
                  Agregar producto
                </AdminButton>
              </Link>
              )}
            </>
          ) : null
        }
        toolbar={
          !catalogoVacio ? (
            <AdminToolbar>
              <SearchInput
                placeholder="Buscar productos"
                value={filtro.q ?? ""}
                onChange={(e) =>
                  catalogo.filtrar({ q: e.target.value }, { esperar: true })
                }
                className="w-full sm:max-w-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                {facetas.categories.length > 0 && (
                  <SelectNative
                    value={filtro.categoria ?? ""}
                    onChange={(e) =>
                      catalogo.filtrar({ categoria: e.target.value })
                    }
                    className="w-auto min-w-[160px]"
                    aria-label="Filtrar por categoria"
                  >
                    <option value="">Todas las categorias</option>
                    {facetas.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </SelectNative>
                )}
                {colecciones.length > 0 && (
                  <SelectNative
                    value={filtro.coleccion ?? ""}
                    onChange={(e) =>
                      catalogo.filtrar({ coleccion: e.target.value })
                    }
                    className="w-auto min-w-[160px]"
                    aria-label="Filtrar por coleccion"
                  >
                    <option value="">Todas las colecciones</option>
                    {colecciones.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </SelectNative>
                )}
                {facetas.brands.length > 0 && (
                  <SelectNative
                    value={filtro.marca ?? ""}
                    onChange={(e) =>
                      catalogo.filtrar({ marca: e.target.value })
                    }
                    className="w-auto min-w-[150px]"
                    aria-label="Filtrar por marca"
                  >
                    <option value="">Todas las marcas</option>
                    {facetas.brands.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </SelectNative>
                )}
                {facetas.attributes.length > 0 && (
                  <SelectNative
                    value={filtro.atributo ?? ""}
                    onChange={(e) =>
                      catalogo.filtrar({ atributo: e.target.value })
                    }
                    className="w-auto min-w-[170px]"
                    aria-label="Filtrar por atributo"
                  >
                    <option value="">Todos los atributos</option>
                    {facetas.attributes.map((a) => (
                      <optgroup key={a.name} label={a.name}>
                        {a.values.map((v) => (
                          <option
                            key={`${a.name}=${v}`}
                            value={`${a.name}=${v}`}
                          >
                            {a.name}: {v}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </SelectNative>
                )}
                <SelectNative
                  value={filtro.publicacion ?? "all"}
                  onChange={(e) =>
                    catalogo.filtrar({ publicacion: e.target.value })
                  }
                  className="w-auto min-w-[160px]"
                  aria-label="Filtrar por estado"
                >
                  <option value="all">Todos los estados</option>
                  <option value="published">Publicados</option>
                  <option value="hidden">Ocultos</option>
                </SelectNative>
                <SelectNative
                  value={filtro.tipo ?? "all"}
                  onChange={(e) => catalogo.filtrar({ tipo: e.target.value })}
                  className="w-auto min-w-[160px]"
                  aria-label="Filtrar por tipo"
                >
                  <option value="all">Todos los tipos</option>
                  <option value="normal">Productos</option>
                  <option value="kits">Kits y combos</option>
                  <option value="kit">Kits</option>
                  <option value="combo">Combos</option>
                </SelectNative>
                <SelectNative
                  value={filtro.stock ?? "all"}
                  onChange={(e) => catalogo.filtrar({ stock: e.target.value })}
                  className="w-auto min-w-[150px]"
                  aria-label="Filtrar por stock"
                >
                  <option value="all">Todo el stock</option>
                  <option value="con-stock">Con stock</option>
                  <option value="pocas">Pocas unidades</option>
                  <option value="agotado">Agotados</option>
                  <option value="sin-control">Sin control de stock</option>
                </SelectNative>
                <SelectNative
                  value={filtro.orden ?? "name-asc"}
                  onChange={(e) => catalogo.filtrar({ orden: e.target.value })}
                  className="w-auto min-w-[160px]"
                  aria-label="Ordenar productos"
                >
                  <option value="name-asc">Nombre A-Z</option>
                  <option value="name-desc">Nombre Z-A</option>
                  <option value="price-asc">Precio menor</option>
                  <option value="price-desc">Precio mayor</option>
                  <option value="stock-asc">Menos stock primero</option>
                </SelectNative>
                <a
                  href={`/api/productos/plantilla?businessId=${businessId}`}
                  className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-xs font-medium transition-colors hover:bg-accent"
                >
                  Plantilla CSV
                </a>
              </div>
            </AdminToolbar>
          ) : null
        }
      />

      {error && (
        <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {aviso && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm"
        >
          {aviso}
        </p>
      )}
      {catalogo.error && (
        <Alert
          variant="error"
          className="mt-6"
          title="No se pudieron cargar los productos"
        >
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

      {/* Solo para lectores de pantalla: la tabla de abajo no se borra mientras carga. */}
      <p role="status" aria-live="polite" className="sr-only">
        {cargando ? "Cargando productos" : ""}
      </p>

      {catalogoVacio && !cargando ? (
        <AdminEmptyState
          icon={ShoppingBag}
          title="Agrega tu primer producto"
          description="Un flujo simple para armar tu catalogo y publicarlo en tu tienda."
          action={
            puedeCrear || puedeImportar ? (
              <div className="flex flex-wrap justify-center gap-2">
                {puedeCrear && (
                  <Link href="/admin/productos/nuevo">
                    <AdminButton>
                      <Plus className="size-4" aria-hidden />
                      Agregar producto
                    </AdminButton>
                  </Link>
                )}
                {puedeImportar && (
                  <AdminButton
                    variant="secondary"
                    onClick={() => setImportando(true)}
                  >
                    <Upload className="size-4" aria-hidden />
                    Importar CSV
                  </AdminButton>
                )}
                {puedeImportar && (
                  <Link href="/admin/productos/lucia">
                    <AdminButton variant="secondary">
                      <RefreshCw className="size-4" aria-hidden />
                      Desde Lucia
                    </AdminButton>
                  </Link>
                )}
              </div>
            ) : null
          }
        />
      ) : total === 0 && !cargando ? (
        <AdminEmptyState
          icon={ShoppingBag}
          title="Sin resultados"
          description="Prueba con otro termino de busqueda o cambia los filtros."
        />
      ) : (
        <div
          className="relative mt-6 overflow-hidden rounded-xl border border-border bg-background"
          aria-busy={cargando}
        >
          {puedeSeleccionar && seleccion.size > 0 && (
            <div
              role="region"
              aria-label="Acciones con los seleccionados"
              className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 px-4 py-2.5 text-sm"
            >
              <span className="font-medium tabular-nums">
                {progreso
                  ? `${VERBOS[progreso.accion].haciendo} ${numero(progreso.hechos)} de ${numero(progreso.total)}…`
                  : `${numero(seleccion.size)} ${seleccion.size === 1 ? "producto seleccionado" : "productos seleccionados"}`}
              </span>
              {!progreso && (podando || revisando) && (
                <span className="text-xs text-muted-foreground">
                  Revisando la seleccion…
                </span>
              )}
              {!progreso &&
                encabezado !== "todos" &&
                total > seleccion.size && (
                  <button
                    type="button"
                    disabled={ocupadaLaSeleccion}
                    className="text-primary underline-offset-2 hover:underline disabled:opacity-60"
                    onClick={alternarTodos}
                  >
                    Seleccionar los {numero(total)}
                  </button>
                )}
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {puedeEditar && (
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    disabled={!!progreso || ocupadaLaSeleccion}
                    onClick={() => aplicarALaSeleccion("PUBLICAR")}
                  >
                    <Eye className="size-4" aria-hidden />
                    Publicar
                  </AdminButton>
                )}
                {puedeEditar && (
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    disabled={!!progreso || ocupadaLaSeleccion}
                    onClick={() => aplicarALaSeleccion("OCULTAR")}
                  >
                    <EyeOff className="size-4" aria-hidden />
                    Ocultar
                  </AdminButton>
                )}
                {puedeEliminar && (
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    disabled={!!progreso || ocupadaLaSeleccion}
                    onClick={() => aplicarALaSeleccion("ELIMINAR")}
                  >
                    <Trash2 className="size-4 text-destructive" aria-hidden />
                    Eliminar
                  </AdminButton>
                )}
                <button
                  type="button"
                  disabled={!!progreso}
                  onClick={() => cambiarSeleccion(() => new Set())}
                  className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent disabled:opacity-50"
                  aria-label="Quitar la seleccion"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          )}
          {/* Lo que ya se veia se queda, atenuado, hasta que llega lo nuevo:
              cambiar de pagina no vuelve a pintar el esqueleto de toda la pantalla. */}
          <div
            className={cn(
              "transition-opacity duration-150",
              cargando && "pointer-events-none opacity-50",
            )}
          >
            <Table>
              <TableHead>
                <tr>
                  {puedeSeleccionar && (
                    <TableHeaderCell className="w-10">
                      <CheckboxDeTodos
                        estado={encabezado}
                        total={total}
                        ocupado={ocupadaLaSeleccion || cargando}
                        onChange={alternarTodos}
                      />
                    </TableHeaderCell>
                  )}
                  <TableHeaderCell>Producto</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell>Precio</TableHeaderCell>
                  <TableHeaderCell>Inventario</TableHeaderCell>
                  <TableHeaderCell className="w-12">
                    <span className="sr-only">Acciones</span>
                  </TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {datos.items.map((p, index) => {
                  const estado = estadoProducto(p);
                  return (
                    <TableRow key={p.id}>
                      {puedeSeleccionar && (
                        <TableCell>
                          <input
                            type="checkbox"
                            className="size-4 rounded border-input"
                            checked={seleccion.has(p.id)}
                            onChange={() =>
                              cambiarSeleccion((s) => alternarUno(s, p.id))
                            }
                            aria-label={`Seleccionar ${p.title}`}
                          />
                        </TableCell>
                      )}
                      <TableCell>
                        <Link
                          href={`/admin/productos/${p.id}`}
                          className="flex items-center gap-3 hover:opacity-80"
                        >
                          <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                            {p.imageUrl ? (
                              <Image
                                src={p.imageUrl}
                                alt=""
                                fill
                                unoptimized
                                priority={index === 0}
                                className="object-cover"
                              />
                            ) : (
                              <ShoppingBag
                                className="absolute inset-0 m-auto size-4 text-subtle"
                                aria-hidden
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {p.title}
                              {p.kitKind && (
                                <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 align-middle text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                  {p.kitKind === "COMBO" ? "Combo" : "Kit"}
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {[p.sku, p.category, p.brand]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                            {p.attributes?.length > 0 && (
                              <p className="truncate text-xs text-muted-foreground/80">
                                {p.attributes
                                  .slice(0, 3)
                                  .map((a) => `${a.name}: ${a.value}`)
                                  .join(" · ")}
                              </p>
                            )}
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone={estado.tone} label={estado.label} />
                      </TableCell>
                      <TableCell>
                        {p.salePriceCents ? (
                          <div>
                            <span className="font-medium">
                              {formatCop(p.salePriceCents)}
                            </span>
                            <span className="ml-2 text-xs text-muted-foreground line-through">
                              {formatCop(p.priceCents)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-medium">
                            {formatCop(p.priceCents)}
                          </span>
                        )}
                        {p.unit && p.unit !== "UNIDAD" && (
                          <span className="text-xs text-muted-foreground">
                            {" "}
                            / {p.unitShort}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "font-medium tabular-nums",
                            estadoDeStock(p.stockQuantity) === "pocas" &&
                              "text-amber-600 dark:text-amber-400",
                            estadoDeStock(p.stockQuantity) === "agotado" &&
                              "text-destructive",
                            estadoDeStock(p.stockQuantity) === "sin-control" &&
                              "font-normal text-muted-foreground",
                          )}
                        >
                          {textoDeStock(
                            p.stockQuantity,
                            p.unitShort ?? "und",
                            p.unit ?? "UNIDAD",
                          )}
                        </span>
                        {p.kitKind && (
                          <span className="block text-xs text-muted-foreground">
                            Calculado de sus componentes
                          </span>
                        )}
                        {!p.published && (
                          <span className="block text-xs text-muted-foreground">
                            Oculto en la tienda
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {puedeSeleccionar && (
                          <DropdownMenu
                            items={[
                              ...(puedeEditar ? [{
                                label: "Editar",
                                onClick: () =>
                                  router.push(
                                    `/admin/productos/${p.id}/editar`,
                                  ),
                              },
                              {
                                label: p.published ? "Ocultar" : "Publicar",
                                onClick: async () => {
                                  setError(null);
                                  const r = await publicarProductoAction(
                                    businessId,
                                    p.id,
                                    !p.published,
                                  );
                                  if (r.error) setError(r.error);
                                  else catalogo.recargar();
                                },
                              }] : []),
                              ...(puedeEliminar ? [{
                                label: "Eliminar",
                                destructive: true,
                                onClick: async () => {
                                  if (
                                    !(await confirmar({
                                      titulo: `¿Eliminar "${p.title}"?`,
                                      detalle: "No se puede deshacer.",
                                      accion: "Eliminar producto",
                                      peligro: true,
                                    }))
                                  )
                                    return;
                                  setError(null);
                                  const r = await borrarProductoAction(
                                    businessId,
                                    p.id,
                                  );
                                  if (r.error) setError(r.error);
                                  else catalogo.recargar();
                                },
                              }] : []),
                            ]}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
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
              totalPages={totalPaginas}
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
