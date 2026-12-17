"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PackagePlus, Trash2 } from "lucide-react";

import { guardarPromocionAction, revisarPromocionAction } from "@/lib/actions/promociones";
import {
  borradorDe,
  borradorNuevo,
  cuantosElegidos,
  estadoEnElProducto,
  NINGUNO,
  promocionDelBorrador,
  resolucionDe,
  solicitudDeSeleccion,
  type BorradorDePromocion,
  type Eleccion,
  type PromotionChange,
  type PromotionDetail,
  type PromotionOptions,
  type PromotionReview,
  type SeleccionDeProductos,
} from "@/lib/admin/promociones";
import { formatCop, formatNumero } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { RevisionDePromocion } from "./revision-de-promocion";
import { Miniatura, SelectorDeProductos } from "./selector-de-productos";

/**
 * Crear o editar una promocion de Tienda > Promociones.
 *
 * Todo se guarda de una vez: textos, reglas, a quienes va, si esta activa y
 * los productos que entran o salen. Antes de guardar se revisa en el servidor
 * (cruces con otras promociones, productos donde no se puede aplicar) y el
 * administrador decide; el servidor lo vuelve a revisar al guardar. Si algo
 * cambio entre medio, se muestra la revision nueva.
 */
export function PromocionFormulario({
  businessId,
  opciones,
  detalle,
  puedeEditar,
}: {
  businessId: string;
  opciones: PromotionOptions;
  /** Null al crear. */
  detalle: PromotionDetail | null;
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const id = detalle?.promotion.id ?? null;
  const [b, setB] = useState<BorradorDePromocion>(() => (detalle ? borradorDe(detalle.promotion) : borradorNuevo()));
  const [agregar, setAgregar] = useState<SeleccionDeProductos>(NINGUNO);
  const [descripcionDeAgregar, setDescripcionDeAgregar] = useState<string | null>(null);
  const [quitar, setQuitar] = useState<ReadonlySet<string>>(new Set());
  const [selector, setSelector] = useState(false);
  const [revision, setRevision] = useState<PromotionReview | null>(null);
  const [avisoDeRevision, setAvisoDeRevision] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  const productos = detalle?.products ?? [];
  const yaIncluidos = new Set(productos.map((p) => p.id));
  const soloLectura = !puedeEditar;
  const cambia = (parcial: Partial<BorradorDePromocion>) => setB((x) => ({ ...x, ...parcial }));

  /** El cambio para el servidor, o por que no se puede leer el formulario. */
  function cambio(aceptoVersion: string | null): PromotionChange | string {
    const promocion = promocionDelBorrador(b, aceptoVersion);
    if (typeof promocion === "string") return promocion;
    const c: PromotionChange = { promotion: promocion };
    const nuevos = solicitudDeSeleccion(agregar);
    if (nuevos) c.add = nuevos;
    if (quitar.size > 0) c.remove = [...quitar];
    return c;
  }

  async function revisar(aviso: string | null = null) {
    const c = cambio(null);
    if (typeof c === "string") {
      setError(c);
      return;
    }
    if (!id && !c.add) {
      setError("Elige al menos un producto para la promocion.");
      return;
    }
    setError(null);
    setTrabajando(true);
    const r = await revisarPromocionAction(businessId, id, c);
    setTrabajando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    setAvisoDeRevision(aviso);
    setRevision(r.valor);
  }

  async function guardar(eleccion: Eleccion, acepto: boolean) {
    if (!revision) return;
    const c = cambio(acepto ? revision.version : null);
    if (typeof c === "string") {
      setError(c);
      setRevision(null);
      return;
    }
    setTrabajando(true);
    const r = await guardarPromocionAction(businessId, id, c, resolucionDe(revision, eleccion));
    setTrabajando(false);
    if (!r.ok) {
      if (r.codigo === "REVISION_DESACTUALIZADA") {
        await revisar(r.mensaje);
        return;
      }
      setRevision(null);
      setError(r.mensaje);
      return;
    }
    const v = r.valor;
    const partes = [`${formatNumero(v.promotion.products.length)} productos en la promocion`];
    if (v.excluded > 0) partes.push(`${formatNumero(v.excluded)} quedaron fuera`);
    if (v.replaced > 0) partes.push(`${formatNumero(v.replaced)} promociones reemplazadas`);
    toast(`Promocion guardada: ${partes.join(", ")}.`, "success");
    setRevision(null);
    setAgregar(NINGUNO);
    setDescripcionDeAgregar(null);
    setQuitar(new Set());
    if (id) router.refresh();
    else router.push(`/admin/promociones/${v.promotion.promotion.id}`);
  }

  // Pide aceptar si queda activa y lo aceptado no es esta version (o nunca se acepto).
  const pideAceptar = !!revision && b.activa && !(detalle?.promotion.accepted && detalle.promotion.version === revision.version);

  return (
    <AdminScroll>
      <AdminPageHeader
        title={detalle ? detalle.promotion.name : "Crear promocion"}
        description="Una promocion para muchos productos a la vez, con las mismas reglas del descuento de cada producto."
        backHref="/admin/promociones"
        backLabel="Promociones"
      />

      {!opciones.available && (
        <Alert variant="warning" className="mt-4">
          Puedes guardarla desactivada, pero no activarla: {bloqueos(opciones.blocks)}.
        </Alert>
      )}
      {detalle?.warnings.map((w) => (
        <Alert key={w} variant="warning" className="mt-4">
          {w}
        </Alert>
      ))}

      <form
        className="mt-6 space-y-8"
        onSubmit={(e) => {
          e.preventDefault();
          void revisar();
        }}
      >
        <fieldset disabled={soloLectura} className="space-y-8">
          <Seccion titulo="Datos" detalle="El nombre es para tu equipo y el cliente; la descripcion la ve el cliente.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Nombre" ayuda="Hasta 60 caracteres">
                <Input value={b.nombre} maxLength={60} onChange={(e) => cambia({ nombre: e.target.value })} />
              </Campo>
              <Campo etiqueta="Descripcion para el cliente" ayuda="No escribas condiciones que mezzi no aplica (medio de pago, cupones...)">
                <Input
                  value={b.descripcion}
                  maxLength={500}
                  onChange={(e) => cambia({ descripcion: e.target.value })}
                />
              </Campo>
            </div>
          </Seccion>

          <Seccion titulo="Descuento" detalle="Por unidad, sobre el precio de lista. Nunca se suma a otra promocion ni a un precio de oferta.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Campo etiqueta="Tipo">
                <SelectNative
                  value={b.tipo}
                  onChange={(e) => cambia({ tipo: e.target.value as BorradorDePromocion["tipo"], valor: "" })}
                >
                  <option value="PORCENTAJE">Porcentaje</option>
                  <option value="IMPORTE_POR_UNIDAD">Valor fijo por unidad</option>
                </SelectNative>
              </Campo>
              <Campo etiqueta={b.tipo === "PORCENTAJE" ? "Porcentaje (1 a 99)" : "Descuento por unidad (pesos)"}>
                <Input
                  inputMode="numeric"
                  value={b.valor}
                  placeholder={b.tipo === "PORCENTAJE" ? "20" : "2.000"}
                  onChange={(e) => cambia({ valor: e.target.value })}
                />
              </Campo>
              <Campo etiqueta="Cantidad minima" ayuda="Del mismo producto en el pedido. Vacio = desde la primera unidad">
                <Input inputMode="numeric" value={b.minima} placeholder="2" onChange={(e) => cambia({ minima: e.target.value })} />
              </Campo>
            </div>
          </Seccion>

          <Seccion titulo="Vigencia" detalle="Dias completos, inclusive, en hora de Colombia.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Campo etiqueta="Desde">
                <Input type="date" value={b.desde} onChange={(e) => cambia({ desde: e.target.value })} />
              </Campo>
              <Campo etiqueta="Hasta">
                <Input type="date" value={b.hasta} onChange={(e) => cambia({ hasta: e.target.value })} />
              </Campo>
              <label className="flex items-center gap-2 self-end pb-2 text-sm">
                <Checkbox checked={b.activa} onChange={() => cambia({ activa: !b.activa })} />
                Activa
              </label>
            </div>
          </Seccion>

          <Seccion
            titulo="Quienes pueden acceder a esta promocion?"
            detalle="Se comprueba en mezzi con el registro de clientes, no con lo que diga el cliente o el agente."
          >
            <div className="space-y-3 text-sm">
              <label className="flex items-start gap-2">
                <input type="radio" name="audiencia" checked={b.paraTodos} onChange={() => cambia({ paraTodos: true })} className="mt-1" />
                <span>
                  <span className="font-medium">Todos los clientes</span>
                  <span className="block text-muted-foreground">Tambien quien compra en la tienda web o un sitio sin identificarse.</span>
                </span>
              </label>
              <label className="flex items-start gap-2">
                <input type="radio" name="audiencia" checked={!b.paraTodos} onChange={() => cambia({ paraTodos: false })} className="mt-1" />
                <span>
                  <span className="font-medium">Solo algunos clientes</span>
                  <span className="block text-muted-foreground">
                    Se aplica a quien se puede identificar: quien escribe por WhatsApp. En la tienda web y los sitios no se
                    muestra como garantizada.
                  </span>
                </span>
              </label>
              {!b.paraTodos && (
                <div className="ml-6 grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-2">
                  {opciones.customerTypes.length === 0 && (
                    <p className="text-muted-foreground sm:col-span-2">
                      Aun no tienes tipos de cliente. Crealos en Tienda &gt; Clientes.
                    </p>
                  )}
                  {opciones.customerTypes.map((t) => (
                    <label key={t.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={b.tipos.includes(t.id)}
                        onChange={() =>
                          cambia({ tipos: b.tipos.includes(t.id) ? b.tipos.filter((x) => x !== t.id) : [...b.tipos, t.id] })
                        }
                      />
                      {t.name}
                    </label>
                  ))}
                  <label className="flex items-start gap-2 sm:col-span-2">
                    <Checkbox checked={b.sinTipo} onChange={() => cambia({ sinTipo: !b.sinTipo })} />
                    <span>
                      Clientes sin tipo asignado
                      <span className="block text-xs text-muted-foreground">Sin tipo y con al menos una compra pagada o entregada.</span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2 sm:col-span-2">
                    <Checkbox checked={b.nuevos} onChange={() => cambia({ nuevos: !b.nuevos })} />
                    <span>
                      Clientes nuevos
                      <span className="block text-xs text-muted-foreground">
                        Sin tipo y sin compras anteriores, por ejemplo quien escribe por primera vez. Usar la promocion no le
                        asigna ningun tipo.
                      </span>
                    </span>
                  </label>
                </div>
              )}
            </div>
          </Seccion>
        </fieldset>

        <Seccion
          titulo="Productos"
          detalle={detalle ? `${formatNumero(productos.length)} en la promocion.` : "Elige los productos que tendran esta promocion."}
        >
          <div className="space-y-3">
            {puedeEditar && (
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setSelector(true)}>
                  <PackagePlus aria-hidden />
                  {detalle ? "Agregar productos" : "Elegir productos"}
                </Button>
                {cuantosElegidos(agregar) > 0 && (
                  <>
                    <Badge>{detalle ? `Se agregaran ${descripcionDeAgregar}` : descripcionDeAgregar}</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAgregar(NINGUNO);
                        setDescripcionDeAgregar(null);
                      }}
                    >
                      Quitar la eleccion
                    </Button>
                  </>
                )}
                {quitar.size > 0 && (
                  <Badge variant="danger">
                    Se retiraran {formatNumero(quitar.size)} {quitar.size === 1 ? "producto" : "productos"}
                  </Badge>
                )}
              </div>
            )}
            {productos.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-border">
                <Table>
                  <TableHead>
                    <tr>
                      <TableHeaderCell>Producto</TableHeaderCell>
                      <TableHeaderCell>Precio</TableHeaderCell>
                      <TableHeaderCell className="hidden sm:table-cell">Con la promocion</TableHeaderCell>
                      <TableHeaderCell className="hidden md:table-cell">Estado</TableHeaderCell>
                      {puedeEditar && <TableHeaderCell className="w-px"><span className="sr-only">Retirar</span></TableHeaderCell>}
                    </tr>
                  </TableHead>
                  <TableBody>
                    {productos.map((p) => {
                      const saldra = quitar.has(p.id);
                      return (
                        <TableRow key={p.id} className={saldra ? "opacity-50" : undefined}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Miniatura url={p.imageUrl} />
                              <div className="min-w-0">
                                <p className="truncate font-medium">{p.title}</p>
                                <p className="text-xs text-muted-foreground">{p.sku}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">{formatCop(p.priceCents)}</TableCell>
                          <TableCell className="hidden whitespace-nowrap sm:table-cell">
                            {p.promotionPriceCents == null ? "—" : formatCop(p.promotionPriceCents)}
                          </TableCell>
                          <TableCell className="hidden text-xs md:table-cell">{estadoEnElProducto(p.state)}</TableCell>
                          {puedeEditar && (
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={saldra ? `Dejar ${p.title}` : `Retirar ${p.title}`}
                                onClick={() =>
                                  setQuitar((q) => {
                                    const n = new Set(q);
                                    if (n.has(p.id)) n.delete(p.id);
                                    else n.add(p.id);
                                    return n;
                                  })
                                }
                              >
                                <Trash2 aria-hidden />
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </Seccion>

        {error && <Alert variant="error">{error}</Alert>}

        {puedeEditar && (
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={() => router.push("/admin/promociones")}>
              Cancelar
            </Button>
            <Button type="submit" loading={trabajando && !revision}>
              Revisar y guardar
            </Button>
          </div>
        )}
      </form>

      {selector && (
        <SelectorDeProductos
          businessId={businessId}
          opciones={opciones}
          yaIncluidos={yaIncluidos}
          onCerrar={() => setSelector(false)}
          onUsar={(s, desc) => {
            setAgregar(s);
            setDescripcionDeAgregar(desc);
            setSelector(false);
          }}
        />
      )}

      {revision && (
        <RevisionDePromocion
          key={revision.review}
          revision={revision}
          activa={b.activa}
          pideAceptar={pideAceptar}
          aviso={avisoDeRevision}
          guardando={trabajando}
          onCerrar={() => setRevision(null)}
          onConfirmar={(e, acepto) => void guardar(e, acepto)}
        />
      )}
    </AdminScroll>
  );
}

function Seccion({ titulo, detalle, children }: { titulo: string; detalle?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold">{titulo}</h2>
        {detalle && <p className="text-xs text-muted-foreground">{detalle}</p>}
      </div>
      {children}
    </section>
  );
}

function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-xs text-muted-foreground">{ayuda}</span>}
    </label>
  );
}

/** Lo que impide activar promociones, en palabras. */
export function bloqueos(codigos: string[]): string {
  return codigos
    .map((c) =>
      c === "SIN_MODULO_TIENDA"
        ? "el modulo Tienda esta apagado"
        : c === "TIENDA_EXTERNA"
          ? "hay una tienda externa conectada"
          : "el sitio con IA es de antes de las promociones (publicalo de nuevo)",
    )
    .join(", ");
}
