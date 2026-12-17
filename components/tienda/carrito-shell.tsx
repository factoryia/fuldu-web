"use client";

import type { ReactNode } from "react";

import { CarritoProvider, useCarritoOpcional } from "@/components/tienda/carrito-context";
import { CarritoSheet } from "@/components/tienda/carrito-sheet";
import { cn } from "@/lib/utils";
import type { Storefront } from "@/types";

/** Envuelve la tienda con carrito + sheet lateral. */
export function CarritoShell({
  tienda,
  children,
  contained = false,
  className,
}: {
  tienda: Storefront;
  children: ReactNode;
  /** El sheet se queda dentro de este marco, no encima de toda la ventana. */
  contained?: boolean;
  className?: string;
}) {
  return (
    <CarritoProvider tienda={tienda}>
      <MarcoCarrito contained={contained} className={className}>
        {children}
      </MarcoCarrito>
    </CarritoProvider>
  );
}

function MarcoCarrito({
  contained,
  className,
  children,
}: {
  contained: boolean;
  className?: string;
  children: ReactNode;
}) {
  const carrito = useCarritoOpcional();
  return (
    <div
      className={cn(
        contained && "relative isolate flex min-h-0 flex-1 flex-col",
        contained && carrito?.abierto && "overflow-hidden",
        className,
      )}
    >
      {children}
      <CarritoSheet contained={contained} />
    </div>
  );
}
