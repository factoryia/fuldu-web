"use client";

import { useState, useTransition } from "react";
import { ShoppingBag } from "lucide-react";

import { vincularProductoAction } from "@/lib/actions/comentarios";
import { SelectNative } from "@/components/ui/select-native";
import { toast } from "@/lib/toast";
import type { Product } from "@/types";

/**
 * De que producto habla esta publicacion.
 *
 * Con el vinculo puesto, la respuesta automatica puede nombrar lo que el
 * cliente esta mirando y decir su precio de verdad, del catalogo.
 *
 * Sin vinculo NO deja de contestar: lo intenta por el enlace que traiga el
 * texto de la publicacion y por el titulo. Esto es para las veces que no
 * acierta -dos productos parecidos, un titulo que no los nombra- y para las
 * publicaciones donde el precio importa.
 */
export function ProductoDeLaPublicacion({
  businessId,
  postRef,
  productos,
  actual,
  plano = false,
}: {
  businessId: string;
  postRef: string;
  productos: Product[];
  actual: string | null;
  /** Dentro de otra tarjeta: sin marco propio, que serian dos cajas. */
  plano?: boolean;
}) {
  const [elegido, setElegido] = useState(actual ?? "");
  const [pending, startTransition] = useTransition();

  if (productos.length === 0) return null;

  function cambiar(valor: string) {
    const anterior = elegido;
    setElegido(valor);
    startTransition(async () => {
      const r = await vincularProductoAction(businessId, postRef, valor === "" ? null : valor);
      if (r.error) {
        setElegido(anterior);
        toast.error(r.error);
        return;
      }
      toast.success(
        valor === ""
          ? "Listo. La respuesta vuelve a hablar en general."
          : "Listo. La respuesta ya puede nombrar ese producto y su precio.",
      );
    });
  }

  return (
    <div className={plano ? "" : "rounded-xl border border-border bg-card p-4"}>
      <label className="block">
        <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <ShoppingBag className="size-3.5" aria-hidden />
          De que producto es esta publicacion
        </span>
        <SelectNative
          value={elegido}
          disabled={pending}
          onChange={(e) => cambiar(e.target.value)}
        >
          <option value="">Que lo busque por el texto de la publicacion</option>
          {productos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </SelectNative>
      </label>
      <p className="mt-2 text-xs text-muted-foreground">
        Sirve para que la respuesta automatica sepa de que esta hablando. Eligiendolo,
        puede nombrar el producto y decir su precio tal y como esta en tu catalogo, sin
        inventarselo. Si lo dejas en automatico lo busca por el enlace o el titulo de la
        publicacion, y con dos productos parecidos a veces no acierta.
      </p>
    </div>
  );
}
