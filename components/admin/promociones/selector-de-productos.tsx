"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";

import { catalogoDePromocionesAction } from "@/lib/actions/promociones";
import {
  alternar,
  alternarPagina,
  claveDeFiltros,
  cuantosElegidos,
  estaElegido,
  estadoDeLaPagina,
  NINGUNO,
  otraPromocion,
  pesosDelFiltro,
  todosLosFiltrados,
  type CatalogFilters,
  type CatalogPage,
  type Disponibilidad,
  type FiltroDePromocion,
  type PromotionOptions,
  type SeleccionDeProductos,
} from "@/lib/admin/promociones";
import { formatCop, formatNumero } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";

const POR_PAGINA = 25;

/**
 * Elegir muchos productos para una promocion: por fila, por pagina o "todos
 * los que coinciden con los filtros" aunque esten en varias paginas (viaja
 * como los filtros mas los desmarcados y el servidor la resuelve). Cambiar los
 * filtros con "todos" elegido empieza una seleccion nueva, y se dice.
 *
 * Los productos que ya estan en la promocion se muestran pero no se eligen.
 */
export function SelectorDeProductos({
  businessId,
  opciones,
  yaIncluidos,
  onUsar,
  onCerrar,
}: {
  businessId: string;
  opciones: PromotionOptions;
  yaIncluidos: ReadonlySet<string>;
  onUsar: (seleccion: SeleccionDeProductos, descripcion: string) => void;
  onCerrar: () => void;
}) {
  const [filtros, setFiltros] = useState<CatalogFilters>({});
  const [texto, setTexto] = useState("");
  const [minimo, setMinimo] = useState("");
  const [maximo, setMaximo] = useState("");
  const [pagina, setPagina] = useState(1);
  const [datos, setDatos] = useState<CatalogPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [seleccion, setSeleccion] = useState<SeleccionDeProductos>(NINGUNO);
  const [aviso, setAviso] = useState<string | null>(null);

  // La pagina pedida: el estado se toca solo cuando llega la respuesta (y si
  // sigue siendo la que se pidio); "cargando" lo prende quien cambia la pagina.
  useEffect(() => {
    let vigente = true;
    void catalogoDePromocionesAction(businessId, filtros, pagina, POR_PAGINA).then((r) => {
      if (!vigente) return;
      setCargando(false);
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      setError(null);
      setDatos(r.valor);
    });
    return () => {
      vigente = false;
    };
  }, [businessId, filtros, pagina]);

  const irA = useCallback((p: number) => {
    setCargando(true);
    setPagina(p);
  }, []);

  function aplicar(nuevos: CatalogFilters) {
    if (seleccion.modo === "todos" && claveDeFiltros(seleccion.filtros) !== claveDeFiltros(nuevos)) {
      setSeleccion(NINGUNO);
      setAviso("Cambiaron los filtros: se quito la eleccion de \"todos los que coinciden\".");
    }
    setCargando(true);
    setPagina(1);
    setFiltros(nuevos);
  }

  // La busqueda por texto se aplica sola al dejar de escribir.
  useEffect(() => {
    if (texto.trim() === (filtros.q ?? "")) return;
    const t = window.setTimeout(() => aplicar({ ...filtros, q: texto.trim() || undefined }), 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto]);

  const filas = datos?.items ?? [];
  const total = datos?.total ?? 0;
  const ids = filas.filter((p) => !yaIncluidos.has(p.id)).map((p) => p.id);
  const pagina_ = estadoDeLaPagina(seleccion, ids);
  const elegidos = cuantosElegidos(seleccion);

  function usar() {
    const desc =
      seleccion.modo === "todos"
        ? `${formatNumero(elegidos)} productos que coinciden con los filtros`
        : `${formatNumero(elegidos)} ${elegidos === 1 ? "producto elegido" : "productos elegidos"}`;
    onUsar(seleccion, desc);
  }

  return (
    <Dialog
      title="Elegir productos"
      description="Filtra el catalogo y marca los productos. Puedes elegir todos los que coinciden aunque esten en varias paginas."
      size="xl"
      onClose={onCerrar}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {formatNumero(elegidos)} {elegidos === 1 ? "elegido" : "elegidos"}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button onClick={usar} disabled={elegidos === 0}>
              Usar {formatNumero(elegidos)} {elegidos === 1 ? "producto" : "productos"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3 text-sm">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            placeholder="Nombre, referencia o marca"
            aria-label="Buscar productos"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className="sm:col-span-2"
          />
          <SelectNative
            aria-label="Categoria"
            value={filtros.category ?? ""}
            onChange={(e) => aplicar({ ...filtros, category: e.target.value || undefined })}
          >
            <option value="">Todas las categorias</option>
            {opciones.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </SelectNative>
          <SelectNative
            aria-label="Marca"
            value={filtros.brand ?? ""}
            onChange={(e) => aplicar({ ...filtros, brand: e.target.value || undefined })}
          >
            <option value="">Todas las marcas</option>
            {opciones.brands.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </SelectNative>
          <SelectNative
            aria-label="Promociones"
            value={filtros.promotion ?? "ALL"}
            onChange={(e) => aplicar({ ...filtros, promotion: e.target.value as FiltroDePromocion })}
          >
            <option value="ALL">Con y sin promocion</option>
            <option value="WITH">Con promocion activa</option>
            <option value="WITHOUT">Sin promocion</option>
          </SelectNative>
          <SelectNative
            aria-label="Disponibilidad"
            value={filtros.availability ?? "ALL"}
            onChange={(e) => aplicar({ ...filtros, availability: e.target.value as Disponibilidad })}
          >
            <option value="ALL">Cualquier disponibilidad</option>
            <option value="PUBLISHED">Publicados</option>
            <option value="HIDDEN">Ocultos</option>
            <option value="IN_STOCK">Con unidades</option>
            <option value="OUT_OF_STOCK">Agotados</option>
          </SelectNative>
          <form
            className="flex gap-2 sm:col-span-2"
            onSubmit={(e) => {
              e.preventDefault();
              aplicar({ ...filtros, minPriceCents: pesosDelFiltro(minimo), maxPriceCents: pesosDelFiltro(maximo) });
            }}
          >
            <Input
              aria-label="Precio minimo"
              placeholder="Precio desde"
              inputMode="numeric"
              value={minimo}
              onChange={(e) => setMinimo(e.target.value)}
            />
            <Input
              aria-label="Precio maximo"
              placeholder="Precio hasta"
              inputMode="numeric"
              value={maximo}
              onChange={(e) => setMaximo(e.target.value)}
            />
            <Button type="submit" variant="outline" size="md">
              Aplicar
            </Button>
          </form>
        </div>

        {aviso && <Alert variant="info">{aviso}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>
            {formatNumero(total)} {total === 1 ? "producto coincide" : "productos coinciden"}
          </span>
          {total > 0 && seleccion.modo !== "todos" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setAviso(null);
                setSeleccion(todosLosFiltrados(filtros, total));
              }}
            >
              Elegir los {formatNumero(total)} que coinciden
            </Button>
          )}
          {elegidos > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setSeleccion(NINGUNO)}>
              Quitar la eleccion
            </Button>
          )}
        </div>

        <div
          className={`overflow-x-auto rounded-xl border border-border ${cargando ? "opacity-60" : ""}`}
          aria-busy={cargando}
        >
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell className="w-10">
                  <Checkbox
                    aria-label="Elegir todos los de esta pagina"
                    checked={pagina_.todos}
                    indeterminate={pagina_.algunos}
                    disabled={ids.length === 0}
                    onChange={() => setSeleccion((s) => alternarPagina(s, ids, !pagina_.todos))}
                  />
                </TableHeaderCell>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell className="hidden md:table-cell">Categoria</TableHeaderCell>
                <TableHeaderCell>Precio</TableHeaderCell>
                <TableHeaderCell className="hidden lg:table-cell">Promocion vigente</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {filas.map((p) => {
                const incluido = yaIncluidos.has(p.id);
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Checkbox
                        aria-label={`Elegir ${p.title}`}
                        checked={incluido || estaElegido(seleccion, p.id)}
                        disabled={incluido}
                        onChange={() => setSeleccion((s) => alternar(s, p.id))}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Miniatura url={p.imageUrl} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{p.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.sku}
                            {!p.published && " · oculto"}
                            {p.stock === 0 && " · agotado"}
                            {incluido && " · ya esta en la promocion"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{p.category ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatCop(p.priceCents)}
                      {p.salePriceCents != null && (
                        <Badge variant="warning" className="ml-2">
                          Oferta {formatCop(p.salePriceCents)}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                      {p.promotions.length === 0 ? "—" : p.promotions.map((o) => otraPromocion(o)).join("; ")}
                    </TableCell>
                  </TableRow>
                );
              })}
              {!cargando && filas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                    Ningun producto coincide con los filtros.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {total > POR_PAGINA && (
          <Pagination
            page={pagina}
            totalPages={Math.max(1, Math.ceil(total / POR_PAGINA))}
            pageSize={POR_PAGINA}
            onPageChange={irA}
          />
        )}
      </div>
    </Dialog>
  );
}

export function Miniatura({ url }: { url: string | null }) {
  return (
    <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
      {url ? (
        <Image src={url} alt="" fill unoptimized className="object-cover" />
      ) : (
        <ShoppingBag className="absolute inset-0 m-auto size-4 text-subtle" aria-hidden />
      )}
    </div>
  );
}
