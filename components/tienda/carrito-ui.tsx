"use client";

import { ShoppingCart } from "lucide-react";

import { useCarrito, useCarritoOpcional } from "@/components/tienda/carrito-context";
import { normalizarAccion } from "@/lib/editor/enlaces";
import type { StorefrontProduct } from "@/types";

export function IconoCarrito({
  className = "",
  tamano = "NORMAL",
}: {
  className?: string;
  tamano?: string;
}) {
  const carrito = useCarrito();
  const medidas =
    tamano === "PEQUENO"
      ? { boton: "p-1.5", icono: "size-4" }
      : tamano === "GRANDE"
        ? { boton: "p-3", icono: "size-6" }
        : { boton: "p-2", icono: "size-5" };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        carrito.abrir();
      }}
      className={`relative inline-flex items-center justify-center rounded-lg border transition-colors hover:opacity-80 ${medidas.boton} ${className}`}
      style={{ borderColor: "var(--linea)" }}
      aria-label={`Carrito, ${carrito.cantidad} productos`}
    >
      <ShoppingCart className={medidas.icono} aria-hidden />
      {carrito.cantidad > 0 && (
        <span
          className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold text-white"
          style={{ backgroundColor: "var(--acento)" }}
        >
          {carrito.cantidad > 9 ? "9+" : carrito.cantidad}
        </span>
      )}
    </button>
  );
}

export function BotonAbrirCarrito({
  texto,
  tipo = "SOLIDO",
}: {
  texto?: string;
  tipo?: string;
}) {
  const carrito = useCarrito();
  if (!texto) return null;

  const clase =
    "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90";
  const estilo =
    tipo === "BORDE"
      ? { border: "1px solid var(--linea)", color: "var(--tinta)" }
      : { backgroundColor: "var(--acento)", color: "#ffffff" };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        carrito.abrir();
      }}
      className={clase}
      style={estilo}
    >
      <ShoppingCart className="size-4" aria-hidden />
      {texto}
    </button>
  );
}

export function AgregarAlCarrito({
  producto,
  compacto = false,
}: {
  producto: StorefrontProduct;
  compacto?: boolean;
}) {
  const carrito = useCarritoOpcional();
  if (!carrito) return null;
  const agotado = producto.inStock === false;

  return (
    <button
      type="button"
      disabled={agotado}
      onClick={() => carrito.agregar(producto)}
      className={`inline-flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:opacity-90 ${
        compacto ? "" : "mt-3 w-full"
      }`}
      style={{ borderColor: "var(--linea)", color: "var(--tinta)", opacity: agotado ? 0.5 : undefined }}
    >
      {agotado ? "Agotado" : "Agregar al carrito"}
    </button>
  );
}

export function esAccionCarrito(accion: unknown) {
  return normalizarAccion(accion).tipo === "CARRITO";
}
