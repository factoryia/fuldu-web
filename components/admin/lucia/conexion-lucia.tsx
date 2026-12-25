"use client";

import { useState, useTransition } from "react";
import { Power, Receipt, Trash2 } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import { borrarLuciaAction, encenderLuciaAction, guardarLuciaAction } from "@/lib/actions/lucia";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ConexionLucia } from "@/types";

/**
 * La conexion con Lucia: direccion, Business-Id y token, y si cada pedido
 * pagado se manda solo. El token se escribe y nunca se lee de vuelta.
 */
export function ConexionLuciaForm({
  businessId,
  actual,
  puedeCambiar = true,
  puedeQuitar = true,
}: {
  businessId: string;
  actual: ConexionLucia | null;
  /** PUT_FACTURACION_TIENDA: conectar, cambiar, encender y apagar (permisos v2). */
  puedeCambiar?: boolean;
  /** DELETE_FACTURACION_TIENDA: quitar la conexion. */
  puedeQuitar?: boolean;
}) {
  const [conexion, setConexion] = useState(actual);
  const [baseUrl, setBaseUrl] = useState(actual?.baseUrl ?? "");
  const [luciaBusinessId, setLuciaBusinessId] = useState(actual?.luciaBusinessId ?? "");
  const [token, setToken] = useState("");
  const [sucursal, setSucursal] = useState(actual?.subsidiaryId != null ? String(actual.subsidiaryId) : "");
  const [codigoEnvio, setCodigoEnvio] = useState(actual?.codigoDeEnvio ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const numero = sucursal.trim() === "" ? null : Number(sucursal.trim());
    if (numero !== null && (!Number.isInteger(numero) || numero <= 0)) {
      setError("La sucursal es un numero, como 12. Dejala en blanco para usar la principal.");
      return;
    }
    startTransition(async () => {
      const r = await guardarLuciaAction(businessId, {
        baseUrl: baseUrl.trim(),
        luciaBusinessId: luciaBusinessId.trim(),
        token: token.trim(),
        subsidiaryId: numero,
        shippingCode: codigoEnvio.trim() || null,
      });
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setConexion(r.valor);
      setBaseUrl(r.valor.baseUrl);
      // Guardado en el servidor: fuera de la pantalla.
      setToken("");
      toast.success("Conexion con Lucia guardada");
    });
  }

  function encender(activo: boolean) {
    startTransition(async () => {
      const r = await encenderLuciaAction(businessId, activo);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setConexion(r.valor);
      toast.success(activo ? "Los pedidos pagados se mandan a Lucia" : "Lucia apagada");
    });
  }

  async function quitar() {
    if (!(await confirmar({
      titulo: "¿Quitar la conexión con Lucia?",
      detalle: "Los pedidos pagados dejan de mandarse.",
      accion: "Quitar conexión",
      peligro: true,
    }))) return;
    startTransition(async () => {
      const r = await borrarLuciaAction(businessId);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setConexion(null);
      setToken("");
      toast.success("Conexion con Lucia quitada");
    });
  }

  return (
    <div className="space-y-6">
      <div
        className={
          conexion?.activo
            ? "rounded-xl border border-primary/30 bg-primary/[0.04] p-4"
            : "rounded-xl border border-border bg-muted/40 p-4"
        }
      >
        <p className="flex items-center gap-2 text-sm font-medium">
          <Receipt className="size-4 shrink-0" aria-hidden />
          {conexion?.activo
            ? "Cada pedido pagado se registra en Lucia"
            : conexion
              ? "Lucia esta configurada pero apagada"
              : "Lucia no esta conectada"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {conexion
            ? `${conexion.baseUrl.replace(/^https?:\/\//, "")} · negocio ${conexion.luciaBusinessId} · token ${conexion.pistaDelToken}`
            : "Llena los datos que te entrega Lucia y guarda."}
        </p>
      </div>

      <form onSubmit={guardar} className="space-y-4 rounded-xl border border-border bg-background p-5">
        <fieldset disabled={!puedeCambiar} className="space-y-4">
        <Field label="Direccion de su Lucia" htmlFor="lucia-url" hint="La que te entrega Lucia, con https. Si pegas el recurso completo, se quita solo.">
          <Input id="lucia-url" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://su-lucia.com" autoComplete="off" />
        </Field>
        <Field label="Business-Id" htmlFor="lucia-negocio" hint="El id de su negocio en Lucia, por ejemplo 30.">
          <Input id="lucia-negocio" value={luciaBusinessId} onChange={(e) => setLuciaBusinessId(e.target.value)} placeholder="30" autoComplete="off" />
        </Field>
        <Field
          label="Token"
          htmlFor="lucia-token"
          hint={conexion ? "Dejalo en blanco para conservar el guardado. Si generas uno nuevo en Lucia, el anterior deja de servir." : "Es secreto: se guarda cifrado y no se vuelve a mostrar."}
        >
          <Input
            id="lucia-token"
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={conexion ? `Guardado (${conexion.pistaDelToken})` : "El token de Lucia"}
            autoComplete="off"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sucursal (opcional)" htmlFor="lucia-sucursal" hint="En blanco, la principal.">
            <Input id="lucia-sucursal" inputMode="numeric" value={sucursal} onChange={(e) => setSucursal(e.target.value)} placeholder="12" autoComplete="off" />
          </Field>
          <Field label="Codigo del envio en Lucia (opcional)" htmlFor="lucia-envio" hint="El producto 'envio' del catalogo de Lucia. Sin el, el envio va en las notas.">
            <Input id="lucia-envio" value={codigoEnvio} onChange={(e) => setCodigoEnvio(e.target.value)} placeholder="ENVIO" autoComplete="off" />
          </Field>
        </div>
        </fieldset>
        {error && <Alert variant="error">{error}</Alert>}
        {(puedeCambiar || (conexion && puedeQuitar)) && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {conexion && puedeQuitar && (
              <AdminButton type="button" variant="ghost" onClick={quitar} disabled={pendiente}>
                <Trash2 aria-hidden /> Quitar
              </AdminButton>
            )}
            {conexion && puedeCambiar && (
              <AdminButton type="button" variant="secondary" onClick={() => encender(!conexion.activo)} disabled={pendiente}>
                <Power aria-hidden /> {conexion.activo ? "Apagar" : "Encender"}
              </AdminButton>
            )}
            {puedeCambiar && (
              <AdminButton type="submit" loading={pendiente}>
                Guardar
              </AdminButton>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
