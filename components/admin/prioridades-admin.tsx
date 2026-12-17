"use client";

import { useMemo, useState, useTransition } from "react";
import { Package, Tag } from "lucide-react";

import { prioridadDeProductoAction, priorizarMarcaAction, type PrioridadesState } from "@/lib/actions/prioridades";
import {
  AVISO_SIEMPRE,
  DESCRIPCION_PRIORIDADES,
  EXCEPCION_SIN_EFECTO,
  MARCA_SIN_PRODUCTOS,
  MARCA_SIN_VENTA,
  NO_SE_OFRECE,
  SOLO_LECTURA,
  avisoTiendaExterna,
  cuantos,
  estadoDeVenta,
  etiquetaDePrioridad,
  marcaDelProducto,
  normal,
  ordenarMarcas,
  type EstadoDeVenta,
} from "@/lib/prioridades";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader, AdminToolbar } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Spinner } from "@/components/ui/spinner";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import type { StatusTone } from "@/lib/admin/nav";
import type { CatalogPriorities, CatalogPriorityBrand, CatalogPriorityLevel, Product } from "@/types";

type Pestana = "marcas" | "productos";

/** Lo que se pidio en cada fila mientras se guarda: solo esa fila espera. */
type Pendientes = Record<string, string>;

function sin(pendientes: Pendientes, clave: string): Pendientes {
  const copia = { ...pendientes };
  delete copia[clave];
  return copia;
}

/**
 * Tienda > Prioridades: que marcas y que productos ofrece primero el agente
 * cuando encajan con lo que pide el cliente.
 *
 * El estado que se pinta es siempre el que devolvio el backend: al guardar se
 * reemplaza entero con su respuesta, y si falla la fila vuelve sola a lo que
 * estaba guardado (los controles leen el estado, no lo que se pidio).
 */
export function PrioridadesAdmin({
  businessId,
  prioridades,
  productos,
  puedeEditar,
}: {
  businessId: string;
  prioridades: CatalogPriorities;
  productos: Product[];
  puedeEditar: boolean;
}) {
  const [estado, setEstado] = useState(prioridades);
  const [pestana, setPestana] = useState<Pestana>("marcas");
  const [pendientes, setPendientes] = useState<Pendientes>({});
  const [anuncio, setAnuncio] = useState("");
  const [, startTransition] = useTransition();

  function guardar(clave: string, pedido: string, accion: () => Promise<PrioridadesState>, exito: string) {
    if (!puedeEditar || clave in pendientes) return;
    setPendientes((p) => ({ ...p, [clave]: pedido }));
    startTransition(async () => {
      const r = await accion();
      setPendientes((p) => sin(p, clave));
      if (r.prioridades) {
        setEstado(r.prioridades);
        setAnuncio(exito);
        toast.success(exito);
      } else {
        const motivo = r.error ?? "No se pudo guardar.";
        setAnuncio(motivo);
        toast.error(motivo);
      }
    });
  }

  const cambiarMarca = (marca: CatalogPriorityBrand, prioritized: boolean) =>
    guardar(
      `marca:${marca.key}`,
      String(prioritized),
      () => priorizarMarcaAction(businessId, marca.label, prioritized),
      prioritized ? `${marca.label} ahora es prioritaria.` : `${marca.label} ya no es prioritaria.`,
    );

  const cambiarProducto = (producto: Product, valor: string) =>
    guardar(
      `producto:${producto.id}`,
      valor,
      () => prioridadDeProductoAction(businessId, producto.id, (valor || null) as CatalogPriorityLevel | null),
      `Prioridad de ${producto.title} guardada.`,
    );

  return (
    <AdminScroll>
      <AdminPageHeader title="Prioridades del agente" description={DESCRIPCION_PRIORIDADES} />

      <div className="mt-6 space-y-3">
        <Alert variant="info">{AVISO_SIEMPRE}</Alert>
        {estado.externalStore && (
          <Alert variant="warning">{avisoTiendaExterna(estado.externalStore.domain)}</Alert>
        )}
        {!puedeEditar && <Alert variant="info">{SOLO_LECTURA}</Alert>}
      </div>

      {/* Lo que paso al guardar, para quien no esta mirando el aviso de la esquina. */}
      <p className="sr-only" role="status" aria-live="polite">
        {anuncio}
      </p>

      <Tabs
        className="mt-6"
        tabs={[
          { id: "marcas", label: "Marcas" },
          { id: "productos", label: "Productos" },
        ]}
        active={pestana}
        onChange={(id) => setPestana(id as Pestana)}
      />

      {pestana === "marcas" ? (
        <PestanaMarcas
          marcas={estado.brands}
          puedeEditar={puedeEditar}
          pendientes={pendientes}
          onCambiar={cambiarMarca}
        />
      ) : (
        <PestanaProductos
          productos={productos}
          estado={estado}
          puedeEditar={puedeEditar}
          pendientes={pendientes}
          onCambiar={cambiarProducto}
        />
      )}
    </AdminScroll>
  );
}

function PestanaMarcas({
  marcas,
  puedeEditar,
  pendientes,
  onCambiar,
}: {
  marcas: CatalogPriorityBrand[];
  puedeEditar: boolean;
  pendientes: Pendientes;
  onCambiar: (marca: CatalogPriorityBrand, prioritized: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState<"todas" | "prioritarias">("todas");
  // El orden (prioritarias primero, luego por nombre) se fija al abrir la
  // pestana: si se reordenara al guardar, la fila saltaria y el control
  // perderia el foco. Al volver a la pestana se ordena de nuevo.
  const [orden] = useState(() => ordenarMarcas(marcas).map((m) => m.key));
  const conProductos = useMemo(() => {
    const lugar = (m: CatalogPriorityBrand) => {
      const i = orden.indexOf(m.key);
      return i < 0 ? orden.length : i;
    };
    return ordenarMarcas(marcas.filter((m) => m.products > 0)).sort((a, b) => lugar(a) - lugar(b));
  }, [marcas, orden]);
  const sinProductos = useMemo(() => ordenarMarcas(marcas.filter((m) => m.products === 0)), [marcas]);
  const visibles = useMemo(() => {
    const q = normal(query);
    return conProductos.filter(
      (m) =>
        (filtro === "todas" || m.prioritized) &&
        (!q || normal(m.label).includes(q) || m.spellings.some((s) => normal(s).includes(q))),
    );
  }, [conProductos, query, filtro]);

  return (
    <div className="mt-6 space-y-6">
      {conProductos.length === 0 ? (
        <AdminEmptyState
          icon={Tag}
          title="Tus productos no tienen marca todavia"
          description="Ponsela en cada producto o en la columna marca del CSV."
          action={<ButtonLink href="/admin/productos">Ir a Productos</ButtonLink>}
        />
      ) : (
        <>
          <AdminToolbar>
            <SearchInput
              aria-label="Buscar marca"
              placeholder="Buscar marca"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Mostrar
              <SelectNative
                value={filtro}
                onChange={(e) => setFiltro(e.target.value as "todas" | "prioritarias")}
                className="w-40"
              >
                <option value="todas">Todas</option>
                <option value="prioritarias">Prioritarias</option>
              </SelectNative>
            </label>
          </AdminToolbar>

          {visibles.length === 0 ? (
            <AdminEmptyState icon={Tag} title="Sin resultados" description="Prueba con otro nombre o quita el filtro." />
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <Table>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Marca</TableHeaderCell>
                    <TableHeaderCell>Productos</TableHeaderCell>
                    <TableHeaderCell>Prioridad</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {visibles.map((m) => {
                    const clave = `marca:${m.key}`;
                    const guardando = clave in pendientes;
                    const otras = m.spellings.filter((s) => s !== m.label);
                    return (
                      <TableRow key={m.key}>
                        <TableCell>
                          <span className="font-medium">{m.label}</span>
                          {otras.length > 0 && (
                            <span className="block text-xs text-muted-foreground">Tambien escrita: {otras.join(", ")}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {cuantos(m.products, "producto", "productos")} · {m.sellable} a la venta
                          {m.sellable === 0 && (
                            <span className="block text-xs text-muted-foreground">{MARCA_SIN_VENTA}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <label className="inline-flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="size-4"
                              aria-label={`Priorizar ${m.label}`}
                              checked={guardando ? pendientes[clave] === "true" : m.prioritized}
                              disabled={!puedeEditar}
                              aria-disabled={guardando || undefined}
                              aria-busy={guardando || undefined}
                              onChange={(e) => !guardando && onCambiar(m, e.target.checked)}
                            />
                            <span>Prioritaria</span>
                            {guardando && <Spinner />}
                          </label>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      {sinProductos.length > 0 && (
        <section aria-labelledby="marcas-sin-productos" className="space-y-2">
          <h2 id="marcas-sin-productos" className="text-sm font-medium">
            Marcas priorizadas que ya no estan en tu catalogo
          </h2>
          <p className="text-xs text-muted-foreground">{MARCA_SIN_PRODUCTOS}</p>
          <ul className="divide-y divide-border rounded-xl border border-border bg-background">
            {sinProductos.map((m) => {
              const guardando = `marca:${m.key}` in pendientes;
              return (
                <li key={m.key} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="font-medium">{m.label}</span>
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    aria-label={`Quitar la prioridad de ${m.label}`}
                    disabled={!puedeEditar}
                    aria-busy={guardando || undefined}
                    onClick={() => !guardando && onCambiar(m, false)}
                  >
                    {guardando && <Spinner />}
                    Quitar
                  </AdminButton>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

type FiltroDeProductos = "todos" | "con-prioridad" | "regla-propia" | "sin-efecto";

const TONO_DE_VENTA: Record<EstadoDeVenta, StatusTone> = {
  "A la venta": "published",
  Oculto: "hidden",
  "Sin precio": "draft",
  Agotado: "out",
};

function PestanaProductos({
  productos,
  estado,
  puedeEditar,
  pendientes,
  onCambiar,
}: {
  productos: Product[];
  estado: CatalogPriorities;
  puedeEditar: boolean;
  pendientes: Pendientes;
  onCambiar: (producto: Product, valor: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState<FiltroDeProductos>("todos");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const porProducto = useMemo(() => new Map(estado.products.map((p) => [p.productId, p])), [estado.products]);

  const filtrados = useMemo(() => {
    const q = normal(query);
    return productos.filter((p) => {
      const prioridad = porProducto.get(p.id);
      if (filtro === "con-prioridad" && prioridad?.effective !== "PRIORITARIO") return false;
      if (filtro === "regla-propia" && !prioridad?.rule) return false;
      if (filtro === "sin-efecto" && !prioridad?.withoutEffect) return false;
      return !q || [p.title, p.sku, p.brand].some((t) => normal(t).includes(q));
    });
  }, [productos, porProducto, query, filtro]);

  if (productos.length === 0) {
    return (
      <AdminEmptyState
        className="mt-6"
        icon={Package}
        title="Todavia no tienes productos"
        description="Agregalos en Productos y aqui podras priorizarlos."
        action={<ButtonLink href="/admin/productos">Ir a Productos</ButtonLink>}
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(filtrados.length / pageSize));
  const actual = Math.min(page, totalPages);
  const pagina = filtrados.slice((actual - 1) * pageSize, actual * pageSize);

  return (
    <div className="mt-6 space-y-4">
      <AdminToolbar>
        <SearchInput
          aria-label="Buscar producto"
          placeholder="Buscar por nombre, codigo o marca"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          className="w-full sm:max-w-xs"
        />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Mostrar
          <SelectNative
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value as FiltroDeProductos);
              setPage(1);
            }}
            className="w-56"
          >
            <option value="todos">Todos</option>
            <option value="con-prioridad">Con prioridad</option>
            <option value="regla-propia">Con regla propia</option>
            <option value="sin-efecto">Excepciones sin efecto</option>
          </SelectNative>
        </label>
      </AdminToolbar>

      {filtrados.length === 0 ? (
        <AdminEmptyState icon={Package} title="Sin resultados" description="Prueba con otra busqueda o quita el filtro." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Prioridad</TableHeaderCell>
                <TableHeaderCell>Regla</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {pagina.map((p) => {
                const prioridad = porProducto.get(p.id);
                const marcaPriorizada = marcaDelProducto(p, estado.brands)?.prioritized ?? false;
                const venta = estadoDeVenta(p);
                const clave = `producto:${p.id}`;
                const guardando = clave in pendientes;
                const id = `prioridad-${p.id}`;
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <span className="font-medium">{p.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {[p.sku, p.brand].filter(Boolean).join(" · ")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={TONO_DE_VENTA[venta]} label={venta} />
                      {venta !== "A la venta" && (
                        <span className="mt-1 block text-xs text-muted-foreground">{NO_SE_OFRECE}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{etiquetaDePrioridad(prioridad)}</span>
                      {prioridad?.withoutEffect && (
                        <span className="mt-1 block text-xs text-[var(--warning,#b45309)]">{EXCEPCION_SIN_EFECTO}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <label htmlFor={id} className="sr-only">
                        Regla de prioridad de {p.title}
                      </label>
                      <div className="flex items-center gap-2">
                        <SelectNative
                          id={id}
                          className="w-52"
                          value={guardando ? pendientes[clave] : (prioridad?.rule ?? "")}
                          disabled={!puedeEditar}
                          aria-disabled={guardando || undefined}
                          aria-busy={guardando || undefined}
                          onChange={(e) => !guardando && onCambiar(p, e.target.value)}
                        >
                          <option value="">{marcaPriorizada ? "Heredar de la marca" : "Sin prioridad"}</option>
                          <option value="PRIORITARIO">Prioritario</option>
                          {(marcaPriorizada || prioridad?.rule === "ESTANDAR") && (
                            <option value="ESTANDAR">Estandar (excepcion)</option>
                          )}
                        </SelectNative>
                        {guardando && <Spinner />}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="px-4 pb-4">
            <Pagination
              page={actual}
              totalPages={totalPages}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
