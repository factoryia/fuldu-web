"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  guardarCarrito,
  leerCarrito,
  productoAItem,
  totalCarrito,
  type ItemCarrito,
} from "@/lib/tienda/carrito";
import type { Storefront, StorefrontProduct } from "@/types";

interface CarritoContexto {
  items: ItemCarrito[];
  total: number;
  cantidad: number;
  abierto: boolean;
  abrir: () => void;
  cerrar: () => void;
  agregar: (producto: StorefrontProduct, cantidad?: number, abrir?: boolean) => void;
  quitar: (titulo: string) => void;
  cambiarCantidad: (titulo: string, cantidad: number) => void;
  vaciar: () => void;
  tienda: Storefront;
}

const CarritoContext = createContext<CarritoContexto | null>(null);

export function CarritoProvider({ tienda, children }: { tienda: Storefront; children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    setItems(leerCarrito(tienda.slug));
    setListo(true);
  }, [tienda.slug]);

  useEffect(() => {
    if (!listo) return;
    guardarCarrito(tienda.slug, items);
  }, [items, listo, tienda.slug]);

  const agregar = useCallback((producto: StorefrontProduct, cantidad = 1, abrir = true) => {
    // Agotado (sin existencias, o sin existencias registradas en un negocio que lleva inventario): no entra al
    // carrito, venga del boton o del puente de un sitio. El servidor tampoco lo cotiza (cierre de la Fase 3).
    if (producto.inStock === false) return;
    setItems((prev) => {
      const i = prev.findIndex((x) => x.titulo === producto.title);
      if (i < 0) return [...prev, productoAItem(producto, cantidad)];
      return prev.map((x, idx) => (idx === i ? { ...x, cantidad: x.cantidad + cantidad } : x));
    });
    if (abrir) setAbierto(true);
  }, []);

  const quitar = useCallback((titulo: string) => {
    setItems((prev) => prev.filter((x) => x.titulo !== titulo));
  }, []);

  const cambiarCantidad = useCallback((titulo: string, cantidad: number) => {
    if (cantidad < 1) {
      setItems((prev) => prev.filter((x) => x.titulo !== titulo));
      return;
    }
    setItems((prev) => prev.map((x) => (x.titulo === titulo ? { ...x, cantidad } : x)));
  }, []);

  const vaciar = useCallback(() => setItems([]), []);

  const valor = useMemo(
    () => ({
      items,
      total: totalCarrito(items),
      cantidad: items.reduce((s, i) => s + i.cantidad, 0),
      abierto,
      abrir: () => setAbierto(true),
      cerrar: () => setAbierto(false),
      agregar,
      quitar,
      cambiarCantidad,
      vaciar,
      tienda,
    }),
    [items, abierto, agregar, quitar, cambiarCantidad, vaciar, tienda],
  );

  return <CarritoContext.Provider value={valor}>{children}</CarritoContext.Provider>;
}

export function useCarrito() {
  const ctx = useContext(CarritoContext);
  if (!ctx) throw new Error("useCarrito debe usarse dentro de CarritoProvider");
  return ctx;
}

export function useCarritoOpcional() {
  return useContext(CarritoContext);
}
