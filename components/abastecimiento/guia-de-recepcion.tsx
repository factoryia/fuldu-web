import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button-link";

/** Lo que hay preparado para recibir proveedor en el negocio. */
export interface PreparacionDeRecepcion {
  /** Sedes habilitadas en el negocio, reciba o no en ellas quien entra. */
  sedes: number;
  /** Proveedores activos. */
  proveedores: number;
  /** Los de proveedor directo; null si el maestro no cargo. */
  productos: { total: number; sinConversion: number } | null;
}

/** Con una sede, un proveedor y algun producto con conversion ya se puede recibir una factura. */
export function listoParaRecibir({ sedes, proveedores, productos }: PreparacionDeRecepcion) {
  return (
    sedes > 0 && proveedores > 0 && (productos === null || productos.sinConversion < productos.total)
  );
}

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/**
 * Lo que falta para recibir proveedor, con un boton para resolver cada cosa.
 * Solo para quien edita Abastecimiento: antes, sin una sede habilitada la
 * pestana no salia y nadie sabia por que (Camilo, diciembre de 2026).
 */
export function GuiaDeRecepcion({ preparacion }: { preparacion: PreparacionDeRecepcion }) {
  const { sedes, proveedores, productos } = preparacion;
  const pasos = [
    {
      titulo: "Activa la sede que va a recibir",
      hecho: sedes > 0,
      texto:
        sedes > 0
          ? cuantos(sedes, "sede activa.", "sedes activas.")
          : "Marca al menos una sede. Puedes empezar con una sola.",
      boton: "Activar una sede",
      href: "/stock?ver=recepcion",
    },
    {
      titulo: "Agrega el proveedor",
      hecho: proveedores > 0,
      texto:
        proveedores > 0
          ? cuantos(proveedores, "proveedor activo.", "proveedores activos.")
          : "Con su nombre como sale en la factura y su NIT, para reconocerlo al leerla.",
      boton: "Agregar proveedor",
      href: "/stock?ver=recepcion",
    },
    productos === null
      ? {
          titulo: "Di cuánto trae cada producto",
          hecho: false,
          texto: "No se pudo revisar cuáles faltan. Ábrelo para verlos.",
          boton: "Ver productos",
          href: "/stock/maestro?conversion=falta",
        }
      : productos.total === 0
        ? {
            titulo: "Marca los productos que trae el proveedor",
            hecho: false,
            texto: "Ningún producto llega directo del proveedor. Cambia su origen a «Proveedor».",
            boton: "Ver productos",
            href: "/stock/maestro",
          }
        : {
            titulo: "Di cuánto trae cada producto",
            hecho: productos.sinConversion === 0,
            texto:
              productos.sinConversion === 0
                ? "Todos los productos están listos."
                : `Por ejemplo, 1 paquete = 20 porciones. ${
                    productos.sinConversion === 1 ? "Falta" : "Faltan"
                  } ${productos.sinConversion} de ${productos.total}; empieza por los que vas a recibir.`,
            boton: "Completar productos",
            href: "/stock/maestro?conversion=falta",
          },
  ];
  const siguiente = pasos.findIndex((p) => !p.hecho);

  return (
    <section
      aria-label="Qué falta para recibir proveedor"
      className="space-y-4 rounded-xl border border-border bg-card p-4"
    >
      <div className="space-y-1">
        <h2 className="text-base font-medium">Prepara «Recibir proveedor»</h2>
        <p className="text-sm text-muted-foreground">
          La sede toma la foto de la factura y revisa lo que llegó. Antes hay que dejar listas estas
          tres cosas.
        </p>
      </div>
      <ol className="divide-y divide-border">
        {pasos.map((p, i) => (
          <li
            key={p.titulo}
            className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-1 gap-3">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  p.hecho
                    ? "bg-[var(--success)]/12 text-[var(--success)]"
                    : i === siguiente
                      ? "bg-foreground text-background"
                      : "bg-border text-foreground",
                )}
              >
                {p.hecho ? <Check className="size-3.5" aria-label="Listo" /> : i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{p.titulo}</p>
                <p className="text-sm text-muted-foreground">{p.texto}</p>
              </div>
            </div>
            <ButtonLink
              href={p.href}
              size="sm"
              variant={i === siguiente ? "primary" : "outline"}
              className="max-sm:h-10"
            >
              {p.hecho ? "Cambiar" : p.boton}
            </ButtonLink>
          </li>
        ))}
      </ol>
    </section>
  );
}
