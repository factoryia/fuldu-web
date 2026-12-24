"use client";

import { useActionState, useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { guardarProductoAction, type ProductoState } from "@/lib/actions/productos";
import { kilosParaEditar } from "@/lib/envios";
import { pideDecision, promocionAfectable, resumenDelGuardado } from "@/lib/promocion-ante-precio";
import { toast } from "@/lib/toast";
import { PromocionAntePrecioNuevo } from "@/components/admin/promocion-ante-precio-nuevo";
import { PromocionDelProducto } from "@/components/admin/promocion-del-producto";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminDivider, AdminFieldGroup, AdminSection } from "@/components/admin/admin-section";
import { useRutaDeProductos } from "@/components/admin/use-ruta-de-productos";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { GaleriaDeFotos } from "@/components/ui/galeria-de-fotos";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { SelectNative } from "@/components/ui/select-native";
import { AtributosEditor } from "@/components/admin/ficha-de-producto";
import { FichaTecnicaDelProducto } from "@/components/admin/ficha-tecnica-del-producto";
import {
  PRODUCT_UNIT_LABEL,
  type DisponibilidadDePromociones,
  type Product,
  type ProductCollection,
  type ProductUnit,
} from "@/types";

const inicial: ProductoState = {};

function aPesos(cents: number | null): string {
  if (cents == null) return "";
  return new Intl.NumberFormat("es-CO").format(cents / 100);
}

export function ProductoFormularioPagina({
  businessId,
  producto,
  modo,
  sugerencias = { marcas: [], nombres: [], valores: {} },
  colecciones = [],
  categorias = [],
  disponibilidad = null,
  puedeCambiarStock = true,
  costo = "cambiar",
}: {
  businessId: string;
  producto: Product | null;
  modo: "crear" | "editar";
  /** Marcas y atributos que ya usa el catalogo, para no escribirlos distinto cada vez. */
  sugerencias?: { marcas: string[]; nombres: string[]; valores: Record<string, string[]> };
  /** Las colecciones del negocio, para marcar en cuales esta este producto. */
  colecciones?: ProductCollection[];
  /** Las categorias que ya usa el catalogo, para no escribirlas distinto. */
  categorias?: string[];
  /** Si el negocio puede activar promociones; null si no se pudo saber. */
  disponibilidad?: DisponibilidadDePromociones | null;
  /**
   * PUT_INVENTARIO al editar (permisos v2): sin el, la cantidad se ve pero no se
   * cambia. readOnly y no disabled: un campo deshabilitado no viaja, y el
   * backend leeria "sin cantidad" como un cambio de stock.
   */
  puedeCambiarStock?: boolean;
  /**
   * El costo va aparte de la ficha (permisos v2): "cambiar" con GET_ y
   * PUT_COSTOS_PRODUCTOS, "ver" solo con GET_ (se muestra como texto y no
   * viaja), "nada" sin GET_. Nunca un campo vacio que no se puede leer: al
   * guardar borraria el costo que si hay.
   */
  costo?: "cambiar" | "ver" | "nada";
}) {
  const [enColecciones, setEnColecciones] = useState<string[]>(() =>
    producto ? colecciones.filter((c) => c.productIds.includes(producto.id)).map((c) => c.id) : [],
  );
  const [unidad, setUnidad] = useState<ProductUnit>(producto?.unit ?? "UNIDAD");
  const porUnidad = unidad === "UNIDAD" ? "" : ` por ${PRODUCT_UNIT_LABEL[unidad].replace(/^Por /, "")}`;
  const router = useRouter();
  const rutaDeLaLista = useRutaDeProductos(businessId);
  const [state, guardar, guardando] = useActionState(
    guardarProductoAction.bind(null, businessId, producto?.id ?? null),
    inicial,
  );

  const [, startTransition] = useTransition();
  // Mientras se lee el archivo de la ficha tecnica no se guarda: el texto llega al final.
  const [leyendoFicha, setLeyendoFicha] = useState(false);
  // El formulario tal como se intento guardar, mientras se decide que pasa con
  // la promocion de este producto (F5). Mientras tanto el formulario sigue
  // montado detras: nada de lo escrito se pierde.
  const [decidiendo, setDecidiendo] = useState<FormData | null>(null);
  const promocion = promocionAfectable(producto);
  const formulario = useRef<HTMLFormElement>(null);
  // Si el ultimo envio cambiaba la promocion desde su seccion: al guardar se dice como quedo.
  const cambiabaLaPromocion = useRef(false);

  const irDespuesDeGuardar = useCallback(
    (r: ProductoState) => {
      if (cambiabaLaPromocion.current && r.resultado && !r.aviso) {
        cambiabaLaPromocion.current = false;
        toast.success(resumenDelGuardado(r.resultado));
      }
      if (r.aviso && r.productoId) {
        // Quedo el producto pero no la foto o las colecciones: a editarlo, para terminar.
        toast.error(r.aviso);
        router.push(`/admin/productos/${r.productoId}/editar`);
      } else {
        router.push(rutaDeLaLista);
      }
      router.refresh();
    },
    [router, rutaDeLaLista],
  );

  useEffect(() => {
    if (state.guardadoAt) irDespuesDeGuardar(state);
    // El backend sabe de una promocion activa que esta pantalla no tenia (se
    // activo despues de abrirla): se recargan los datos, y el siguiente
    // Guardar ya pregunta que hacer con ella.
    if (state.code === "PROMOCION_INVALIDADA_POR_PRECIO") router.refresh();
  }, [state, irDespuesDeGuardar, router]);

  // Se envia a mano y no con <form action>: con action, React 19 vacia el
  // formulario al terminar aunque haya fallado, y se perdia todo lo escrito
  // y la foto elegida.
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    // Un precio nuevo con una promocion que lo nota: primero se decide que
    // pasa con ella, y se guarda todo junto desde la decision. Si ya se
    // decidio en la seccion Promocion, no se pregunta.
    if (modo === "editar" && pideDecision(producto, datos)) {
      setDecidiendo(datos);
      return;
    }
    cambiabaLaPromocion.current = datos.has("promotionAction");
    startTransition(() => guardar(datos));
  };

  return (
    <AdminScroll>
      <AdminPageHeader
        title={modo === "crear" ? "Agregar producto" : "Editar producto"}
        actions={
          <>
            <Link href={rutaDeLaLista}>
              <AdminButton variant="secondary" type="button">
                Descartar
              </AdminButton>
            </Link>
            <AdminButton type="submit" form="producto-form" loading={guardando} disabled={leyendoFicha}>
              {modo === "crear" ? "Agregar" : "Guardar"}
            </AdminButton>
          </>
        }
      />

      {decidiendo && producto && promocion && (
        <PromocionAntePrecioNuevo
          businessId={businessId}
          producto={producto}
          promocion={promocion}
          datos={decidiendo}
          onGuardado={(r) => {
            setDecidiendo(null);
            toast.success(resumenDelGuardado(r.resultado));
            irDespuesDeGuardar(r);
          }}
          onVolver={() => setDecidiendo(null)}
        />
      )}

      <form id="producto-form" ref={formulario} onSubmit={enviar} className="mt-8">
        {state.error && (
          <Alert variant="error" className="mb-6">
            {state.error}
            {state.code === "PROMOCION_INVALIDADA_POR_PRECIO" &&
              " Ya se cargo la promocion de este producto: pulsa Guardar otra vez para decidir que pasa con ella."}
          </Alert>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-0">
          <div className="space-y-8 lg:pr-8">
            <AdminSection title="Producto">
              <AdminFieldGroup>
                <Field label="Titulo" htmlFor="title" error={state.fieldErrors?.title}>
                  <Input
                    name="title"
                    autoFocus
                    placeholder="Nike Air Max"
                    defaultValue={producto?.title ?? ""}
                    className="admin-control h-10"
                  />
                </Field>

                <Field label="Descripcion" htmlFor="description" error={state.fieldErrors?.description}>
                  <RichTextEditor
                    name="description"
                    defaultValue={producto?.description ?? ""}
                  />
                </Field>

                <Field
                  label="Modo de uso"
                  htmlFor="usageInstructions"
                  hint="Opcional. El agente lo explica solo cuando el cliente pregunta cómo se usa; si está vacío, no dice nada del uso."
                  error={state.fieldErrors?.usageInstructions}
                >
                  {/* El mismo editor de la Descripcion: el backend lo limpia igual y
                      al agente le llega en texto (Product.modoDeUsoEnTexto). */}
                  <RichTextEditor
                    name="usageInstructions"
                    label="Modo de uso"
                    placeholder="Después del shampoo, aplica de medios a puntas, deja actuar 5 minutos y enjuaga."
                    defaultValue={producto?.usageInstructions ?? ""}
                  />
                </Field>

                <FichaTecnicaDelProducto
                  businessId={businessId}
                  producto={producto}
                  error={state.fieldErrors?.technicalSheet}
                  onLeyendo={setLeyendoFicha}
                />
              </AdminFieldGroup>
            </AdminSection>

            <AdminSection title="Fotos">
              <GaleriaDeFotos existentes={producto?.images ?? []} />
            </AdminSection>

            <AdminSection title="Precios">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={`Precio${porUnidad}`} htmlFor="priceCents" error={state.fieldErrors?.priceCents}>
                  <Input
                    name="priceCents"
                    inputMode="numeric"
                    placeholder="300.000"
                    defaultValue={aPesos(producto?.priceCents ?? null)}
                    className="admin-control h-10"
                  />
                </Field>
                <Field label="Precio de oferta" htmlFor="salePriceCents" error={state.fieldErrors?.salePriceCents}>
                  <Input
                    name="salePriceCents"
                    inputMode="numeric"
                    placeholder="Sin oferta"
                    defaultValue={aPesos(producto?.salePriceCents ?? null)}
                    className="admin-control h-10"
                  />
                </Field>
                {costo === "cambiar" && (
                  <Field
                    label={`Costo${porUnidad}`}
                    htmlFor="unitCostCents"
                    hint="Lo que te cuesta a ti. No lo ven tus clientes. Vacio si no lo sabes."
                    error={state.fieldErrors?.unitCostCents}
                  >
                    <Input
                      id="unitCostCents"
                      name="unitCostCents"
                      inputMode="numeric"
                      placeholder="Sin costo"
                      defaultValue={aPesos(producto?.unitCostCents ?? null)}
                      className="admin-control h-10"
                    />
                  </Field>
                )}
                {costo === "ver" && (
                  <div>
                    <p className="text-sm font-medium">{`Costo${porUnidad}`}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {producto?.unitCostCents != null ? `$ ${aPesos(producto.unitCostCents)}` : "Sin costo"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">Tu paquete te deja verlo, no cambiarlo.</p>
                  </div>
                )}
              </div>
            </AdminSection>

            <PromocionDelProducto
              businessId={businessId}
              producto={producto}
              disponibilidad={disponibilidad}
              datosDelProducto={() => new FormData(formulario.current ?? undefined)}
              error={state.fieldErrors?.promotion}
            />

            <AdminSection title="Inventario" description="Cuantas unidades hay y en que se vende.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Cantidad en stock" htmlFor="stockQuantity" error={state.fieldErrors?.stockQuantity}>
                  <Input
                    id="stockQuantity"
                    name="stockQuantity"
                    inputMode="numeric"
                    placeholder="Sin control de stock"
                    defaultValue={producto?.stockQuantity ?? ""}
                    readOnly={!puedeCambiarStock}
                    aria-describedby={puedeCambiarStock ? undefined : "stock-solo-lectura"}
                    className="admin-control h-10"
                  />
                  {!puedeCambiarStock && (
                    <p id="stock-solo-lectura" className="mt-1 text-xs text-muted-foreground">
                      Tu paquete no incluye ajustar el inventario.
                    </p>
                  )}
                </Field>
                {producto && (
                  <input type="hidden" name="previousStockQuantity" value={producto.stockQuantity ?? ""} />
                )}
                <Field label="Se vende" htmlFor="unit">
                  <SelectNative
                    id="unit"
                    name="unit"
                    value={unidad}
                    onChange={(e) => setUnidad(e.target.value as ProductUnit)}
                    className="h-10 w-full"
                  >
                    {(Object.keys(PRODUCT_UNIT_LABEL) as ProductUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {PRODUCT_UNIT_LABEL[u]}
                      </option>
                    ))}
                  </SelectNative>
                </Field>
                <Field label="Peso para el envio (kg)" htmlFor="weightKg" error={state.fieldErrors?.weightKg}>
                  <Input
                    id="weightKg"
                    name="weightKg"
                    inputMode="decimal"
                    placeholder="Sin peso"
                    defaultValue={producto?.weightGrams == null ? "" : kilosParaEditar(producto.weightGrams)}
                    className="admin-control h-10"
                  />
                </Field>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Peso para el envio: lo que pesa una unidad, en kilos (0,25 para 250 g). Se usa si cobras el envio por
                peso en Envios; si un producto no lo tiene, el envio de ese pedido queda por confirmar.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Vacío = no llevas el conteo. En 0 sale como agotado y no se puede comprar. Cuando alguien paga en
                línea, se descuenta solo.
              </p>
            </AdminSection>

            <AdminSection
              title="Ficha del producto"
              description="Agrega la marca y las características que identifican mejor tu producto: tamaño, peso, color, aroma, presentación, material o sabor, según lo que vendas. Te ayudan a organizar y filtrar tus productos en el panel y en tu tienda."
            >
              <Field label="Marca" htmlFor="brand" hint="Ejemplo: Nike, Juan Valdez, Pantene o Sin marca.">
                <Input
                  id="brand"
                  name="brand"
                  list="marcas-del-catalogo"
                  placeholder="Nike, Juan Valdez, Pantene, Sin marca…"
                  defaultValue={producto?.brand ?? ""}
                  className="admin-control h-10"
                />
                <datalist id="marcas-del-catalogo">
                  {sugerencias.marcas.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </Field>
              <div className="mt-4">
                <p className="text-sm font-medium">Atributos</p>
                <p className="mb-2 mt-0.5 text-xs text-muted-foreground">
                  Selecciona una característica o escribe una propia y agrega su valor. Puedes incluir tantas
                  como necesites para describir tu producto.
                </p>
                <AtributosEditor
                  iniciales={producto?.attributes ?? []}
                  nombresSugeridos={sugerencias.nombres}
                  valoresSugeridos={sugerencias.valores}
                  error={state.fieldErrors?.attributes}
                />
              </div>
            </AdminSection>
          </div>

          <aside className="space-y-8 lg:border-l lg:border-border lg:pl-8">
            <AdminSection title="Estado del producto">
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  name="available"
                  defaultChecked={producto?.available ?? true}
                  className="mt-0.5 size-4 rounded border-input accent-primary"
                />
                <span>
                  <span className="block text-sm">Disponible</span>
                  <span className="block text-xs text-muted-foreground">
                    Si esta agotado, no aparece en la tienda ni lo ofrece el agente.
                  </span>
                </span>
              </label>
            </AdminSection>

            <AdminDivider />

            <AdminSection
              title="Organizacion"
              description="La categoria es lo que ES el producto (una sola). Las colecciones son grupos para mostrar en tu tienda, y puede estar en varias."
            >
              <Field
                label="Categoria"
                htmlFor="category"
                hint="Una sola por producto. Si tienes subcategorias (Base bajo Maquillaje), elige la hoja."
              >
                <CategoriaDelProducto inicial={producto?.category ?? ""} categorias={categorias} />
                <p className="mt-1 text-xs text-muted-foreground">
                  <Link href="/admin/categorias" className="underline underline-offset-2 hover:text-foreground">
                    Gestionar arbol de categorias
                  </Link>
                </p>
              </Field>

              <div className="mt-4">
                <p className="text-sm font-medium">Colecciones</p>
                <input type="hidden" name="collectionIds" value={JSON.stringify(enColecciones)} />
                {colecciones.length === 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Todavia no tienes colecciones.{" "}
                    <Link href="/admin/colecciones" className="underline underline-offset-2 hover:text-foreground">
                      Crear una
                    </Link>
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {colecciones.map((c) => {
                      const esta = enColecciones.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={esta}
                          onClick={() =>
                            setEnColecciones((e) => (esta ? e.filter((x) => x !== c.id) : [...e, c.id]))
                          }
                          className={
                            esta
                              ? "rounded-full bg-primary-solid px-3 py-1 text-xs font-medium text-primary-foreground"
                              : "rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
                          }
                        >
                          {esta ? "✓ " : "+ "}
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </AdminSection>

            <AdminFieldGroup>
              <Field label="Codigo SKU" htmlFor="sku">
                <Input
                  name="sku"
                  placeholder="sku-001"
                  defaultValue={producto?.sku ?? ""}
                  readOnly={producto != null}
                  disabled={producto != null}
                  className="admin-control h-10"
                />
              </Field>
            </AdminFieldGroup>
          </aside>
        </div>
      </form>
    </AdminScroll>
  );
}

const OTRA_CATEGORIA = "__otra__";

/**
 * La categoria del producto: se elige de una lista con TODAS las del catalogo, o se escribe una nueva. Antes era un
 * texto con sugerencias (datalist) y el navegador solo sugeria las que se parecian a lo ya escrito: con "Neveras" en
 * el campo, la flecha solo ofrecia "Neveras" y no se podia cambiar sin borrar el texto (Punto Hogar, 20 dic 2026).
 */
function CategoriaDelProducto({ inicial, categorias }: { inicial: string; categorias: string[] }) {
  const opciones = Array.from(new Set([...categorias, inicial].map((c) => c.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base" }),
  );
  const [categoria, setCategoria] = useState(inicial.trim());
  const [escribiendo, setEscribiendo] = useState(opciones.length === 0);
  const [nueva, setNueva] = useState("");

  if (escribiendo) {
    return (
      <div className="flex gap-2">
        <Input
          id="category"
          name="category"
          placeholder="Nombre de la categoria nueva"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
          autoFocus={opciones.length > 0}
          className="admin-control h-10"
        />
        {opciones.length > 0 && (
          <AdminButton type="button" variant="secondary" className="shrink-0" onClick={() => setEscribiendo(false)}>
            Elegir de la lista
          </AdminButton>
        )}
      </div>
    );
  }
  return (
    <>
      <input type="hidden" name="category" value={categoria} />
      <SelectNative
        id="category"
        value={categoria}
        onChange={(e) => {
          if (e.target.value === OTRA_CATEGORIA) {
            setNueva("");
            setEscribiendo(true);
          } else {
            setCategoria(e.target.value);
          }
        }}
      >
        <option value="">Sin categoria</option>
        {opciones.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
        <option value={OTRA_CATEGORIA}>+ Otra categoria...</option>
      </SelectNative>
    </>
  );
}
