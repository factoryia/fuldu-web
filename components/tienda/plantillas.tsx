import Image from "next/image";
import { ShoppingBag } from "lucide-react";

import { AgregarAlCarrito } from "@/components/tienda/carrito-ui";
import { BotonPedir, Precio, porCategoria } from "@/components/tienda/motor";
import type { Storefront, StorefrontProduct } from "@/types";

/**
 * Las tres formas de pintar el mismo catalogo.
 *
 * Cada una existe por una razon distinta, no por variedad. Ninguna toca el
 * precio ni el boton de pedido: eso vive en el motor y es igual para todas.
 */

function Foto({
  p,
  alto,
}: {
  p: StorefrontProduct;
  alto: string;
}) {
  return (
    <div className={`relative ${alto}`} style={{ backgroundColor: "var(--linea)" }}>
      {p.imageUrl ? (
        <Image
          src={p.imageUrl}
          alt={p.title}
          fill
          sizes="(max-width: 640px) 100vw, 33vw"
          unoptimized
          className="object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center">
          <ShoppingBag className="size-8 opacity-40" aria-hidden />
        </div>
      )}
    </div>
  );
}

function Titulo({ texto }: { texto: string }) {
  if (!texto) return null;
  return <h2 className="mb-4 text-lg font-medium">{texto}</h2>;
}

/** Rejilla con foto mediana. Sirve para casi todo, y es la de arranque. */
export function Catalogo({ tienda }: { tienda: Storefront }) {
  return (
    <>
      {porCategoria(tienda.products).map(([categoria, productos]) => (
        <section key={categoria} className="mb-10">
          <Titulo texto={categoria} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {productos.map((p) => (
              <li
                key={p.title}
                className="flex flex-col overflow-hidden rounded-xl border"
                style={{ borderColor: "var(--linea)", backgroundColor: "var(--tarjeta)" }}
              >
                <Foto p={p} alto="aspect-[4/3]" />
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-medium">{p.title}</h3>
                  {p.description && (
                    <p className="mt-1 line-clamp-3 text-sm" style={{ color: "var(--suave)" }}>
                      {p.description}
                    </p>
                  )}
                  <Incluye p={p} />
                  <div className="mt-3">
                    <Precio p={p} />
                  </div>
                  <AgregarAlCarrito producto={p} />
                  <BotonPedir tienda={tienda} p={p} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/**
 * Fotos grandes, a dos columnas.
 *
 * Para quien vende con la vista: inmuebles, comida, artesania. La foto ocupa
 * mas que el texto porque es la que cierra la venta.
 */
export function Vitrina({ tienda }: { tienda: Storefront }) {
  return (
    <>
      {porCategoria(tienda.products).map(([categoria, productos]) => (
        <section key={categoria} className="mb-14">
          <Titulo texto={categoria} />
          <ul className="grid gap-6 md:grid-cols-2">
            {productos.map((p) => (
              <li
                key={p.title}
                className="flex flex-col overflow-hidden rounded-2xl border"
                style={{ borderColor: "var(--linea)", backgroundColor: "var(--tarjeta)" }}
              >
                <Foto p={p} alto="aspect-[3/2]" />
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-medium">{p.title}</h3>
                  {p.description && (
                    <p className="mt-2 text-sm" style={{ color: "var(--suave)" }}>
                      {p.description}
                    </p>
                  )}
                  <Incluye p={p} />
                  <div className="mt-4">
                    <Precio p={p} grande />
                  </div>
                  <AgregarAlCarrito producto={p} />
                  <BotonPedir tienda={tienda} p={p} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/**
 * Lista compacta, con la foto pequena al lado.
 *
 * Para quien tiene muchos productos o servicios sin una foto que valga la
 * pena. En rejilla, cuarenta tarjetas con la misma imagen gris se ven peor
 * que una lista honesta.
 */
export function Lista({ tienda }: { tienda: Storefront }) {
  return (
    <>
      {porCategoria(tienda.products).map(([categoria, productos]) => (
        <section key={categoria} className="mb-10">
          <Titulo texto={categoria} />
          <ul className="divide-y rounded-xl border" style={{ borderColor: "var(--linea)" }}>
            {productos.map((p) => (
              <li
                key={p.title}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                style={{ borderColor: "var(--linea)" }}
              >
                <div className="w-full shrink-0 overflow-hidden rounded-lg sm:w-24">
                  <Foto p={p} alto="aspect-square" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-medium">{p.title}</h3>
                  {p.description && (
                    <p className="mt-0.5 line-clamp-2 text-sm" style={{ color: "var(--suave)" }}>
                      {p.description}
                    </p>
                  )}
                  <Incluye p={p} />
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
                  <Precio p={p} />
                  <AgregarAlCarrito producto={p} compacto />
                  <BotonPedir tienda={tienda} p={p} ancho={false} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/**
 * Lo que incluye un kit o combo (V307): una lista corta con cantidades. El
 * cliente lo compra como una sola unidad con su propio precio.
 */
function Incluye({ p }: { p: StorefrontProduct }) {
  if (!p.includes || p.includes.length === 0) return null;
  return (
    <div className="mt-2 text-sm" style={{ color: "var(--suave)" }}>
      <p className="font-medium" style={{ color: "var(--tinta)" }}>
        {p.kind === "COMBO" ? "Este combo incluye:" : "Este kit incluye:"}
      </p>
      <ul className="mt-0.5 list-disc pl-5">
        {p.includes.map((i, n) => (
          <li key={n}>
            {i.quantity} {i.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
