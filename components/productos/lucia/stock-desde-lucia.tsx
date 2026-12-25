"use client";

import { useState, useTransition } from "react";
import { Copy, KeyRound } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import { crearClaveDeStockLuciaAction, elegirSedeWebLuciaAction } from "@/lib/actions/lucia";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { SelectNative } from "@/components/ui/select-native";
import type { StockDesdeLucia as Estado } from "@/types";

export const URL_STOCK_LUCIA = "https://api.mezzi.app/api/webhooks/lucia/stock";

function fecha(iso: string | null) {
  if (!iso) return "nunca";
  return new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * Lucia avisa a mezzi cuando cambia el stock de un producto en una sede (V247).
 * Aqui se crea la clave con que llama (se ve una sola vez) y se elige que stock
 * ve la tienda: la suma de las sedes o el de una sola.
 */
export function StockDesdeLucia({ businessId, inicial }: { businessId: string; inicial: Estado }) {
  const [estado, setEstado] = useState(inicial);
  const [clave, setClave] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  async function crearClave() {
    if (estado.tieneClave && !(await confirmar({
      titulo: "¿Crear una clave nueva?",
      detalle: "La clave actual deja de servir y Lucia tendrá que usar la nueva.",
      accion: "Crear clave nueva",
      peligro: true,
    }))) {
      return;
    }
    startTransition(async () => {
      const r = await crearClaveDeStockLuciaAction(businessId);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setClave(r.valor.clave);
      setEstado((e) => ({ ...e, tieneClave: true, pista: r.valor.pista, claveCreada: r.valor.creada }));
    });
  }

  function elegir(valor: string) {
    startTransition(async () => {
      const r = await elegirSedeWebLuciaAction(businessId, valor === "" ? null : valor);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setEstado(r.valor);
      toast.success(valor === "" ? "La tienda ve la suma de las sedes" : `La tienda ve el stock de ${valor}`);
    });
  }

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      toast.success("Copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  }

  const sedes = estado.sedes.map((s) => s.codigo);
  if (estado.sedeWeb && !sedes.includes(estado.sedeWeb)) sedes.push(estado.sedeWeb);

  return (
    <section className="space-y-4 rounded-lg border border-border p-4" aria-labelledby="stock-desde-lucia">
      <div>
        <h2 id="stock-desde-lucia" className="text-base font-semibold">Stock desde Lucia</h2>
        <p className="text-sm text-muted-foreground">
          Lucia avisa a fuldu cada vez que cambia el stock de un producto en una sede. El producto se busca por su
          codigo de Lucia o por el SKU de fuldu.
        </p>
      </div>

      <div className="space-y-2 text-sm">
        <div>
          <span className="text-muted-foreground">Direccion: </span>
          <code className="break-all">POST {URL_STOCK_LUCIA}</code>
          <button type="button" className="ml-2 inline-flex align-middle text-muted-foreground hover:text-foreground"
            onClick={() => copiar(URL_STOCK_LUCIA)} aria-label="Copiar direccion">
            <Copy className="size-4" />
          </button>
        </div>
        <div>
          <span className="text-muted-foreground">Clave: </span>
          {estado.tieneClave ? <>termina en <code>{estado.pista}</code>, creada {fecha(estado.claveCreada)}</> : "sin crear"}
        </div>
        <div>
          <span className="text-muted-foreground">Ultimo aviso de Lucia: </span>
          {fecha(estado.ultimaVez)}
        </div>
      </div>

      {clave ? (
        <Alert variant="warning">
          <div className="space-y-2">
            <p>Esta es la clave. Copiala ahora y pasasela a quien programa en Lucia: no se vuelve a mostrar.</p>
            <div className="flex items-center gap-2">
              <code className="break-all rounded bg-muted px-2 py-1">{clave}</code>
              <AdminButton type="button" variant="secondary" size="sm" onClick={() => copiar(clave)}>
                <Copy className="size-4" /> Copiar
              </AdminButton>
            </div>
          </div>
        </Alert>
      ) : null}

      <AdminButton type="button" variant={estado.tieneClave ? "secondary" : "primary"} onClick={crearClave}
        loading={pendiente}>
        <KeyRound className="size-4" /> {estado.tieneClave ? "Cambiar la clave" : "Crear la clave"}
      </AdminButton>

      <div className="space-y-1">
        <label htmlFor="sede-web-lucia" className="text-sm font-medium">Stock que ve la tienda</label>
        <SelectNative id="sede-web-lucia" value={estado.sedeWeb ?? ""} disabled={pendiente}
          onChange={(e) => elegir(e.target.value)}>
          <option value="">La suma de todas las sedes</option>
          {sedes.map((s) => <option key={s} value={s}>Solo {s}</option>)}
        </SelectNative>
        <p className="text-xs text-muted-foreground">
          Las sedes aparecen aqui cuando Lucia manda su primer stock.
        </p>
      </div>

      {estado.sedes.length > 0 ? (
        <ul className="divide-y divide-border rounded-lg border border-border text-sm">
          {estado.sedes.map((s) => (
            <li key={s.codigo} className="flex justify-between gap-4 px-3 py-2">
              <span className="font-medium">{s.codigo}</span>
              <span className="text-muted-foreground">{s.productos} productos · {fecha(s.actualizada)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
