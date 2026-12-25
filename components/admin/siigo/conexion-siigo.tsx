"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Download, Power, Trash2 } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import {
  borrarSiigoAction,
  conectarSiigoAction,
  elegirEnSiigoAction,
  encenderSiigoAction,
  opcionesDeSiigoAction,
  traerProductosDeSiigoAction,
} from "@/lib/actions/siigo";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { ConexionSiigo, OpcionDeSiigo, OpcionesDeSiigo, ProductosDeSiigo } from "@/types";

/**
 * Conectar Siigo en tres pasos: entrar, elegir como se factura y encender.
 * La clave se escribe y nunca se lee de vuelta.
 */
export function ConexionSiigoForm({
  businessId,
  actual,
  puedeCambiar = true,
  puedeQuitar = true,
  puedeTraerProductos = true,
}: {
  businessId: string;
  actual: ConexionSiigo | null;
  puedeCambiar?: boolean;
  puedeQuitar?: boolean;
  /** IMPORT_PRODUCTOS */
  puedeTraerProductos?: boolean;
}) {
  const [conexion, setConexion] = useState(actual);
  const [usuario, setUsuario] = useState(actual?.usuario ?? "");
  const [clave, setClave] = useState("");
  const [opciones, setOpciones] = useState<OpcionesDeSiigo | null>(null);
  const [comprobante, setComprobante] = useState(String(actual?.comprobanteId ?? ""));
  const [vendedor, setVendedor] = useState(String(actual?.vendedorId ?? ""));
  const [pago, setPago] = useState(String(actual?.formaDePagoId ?? ""));
  const [envio, setEnvio] = useState(actual?.codigoDeEnvio ?? "");
  const [traidos, setTraidos] = useState<ProductosDeSiigo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();
  const conectada = conexion !== null;

  const leerOpciones = useCallback(() => {
    opcionesDeSiigoAction(businessId).then((r) => {
      if (r.ok) setOpciones(r.valor);
      else setError(r.message);
    });
  }, [businessId]);

  useEffect(() => {
    if (conectada) leerOpciones();
  }, [conectada, leerOpciones]);

  function hacer<T>(accion: () => Promise<{ ok: true; valor: T } | { ok: false; message: string }>, bien: (v: T) => void) {
    setError(null);
    startTransition(async () => {
      const r = await accion();
      if (r.ok) bien(r.valor);
      else setError(r.message);
    });
  }

  function conectar(e: React.FormEvent) {
    e.preventDefault();
    hacer(
      () => conectarSiigoAction(businessId, usuario.trim(), clave.trim()),
      (valor) => {
        setConexion(valor);
        setClave("");
        setComprobante(String(valor.comprobanteId ?? ""));
        setVendedor(String(valor.vendedorId ?? ""));
        setPago(String(valor.formaDePagoId ?? ""));
        leerOpciones();
        toast.success("Siigo conectado");
      },
    );
  }

  function guardarEleccion(e: React.FormEvent) {
    e.preventDefault();
    if (!comprobante || !vendedor || !pago) {
      setError("Elige el tipo de factura, el vendedor y la forma de pago.");
      return;
    }
    hacer(
      () =>
        elegirEnSiigoAction(businessId, {
          documentTypeId: Number(comprobante),
          sellerId: Number(vendedor),
          paymentTypeId: Number(pago),
          shippingCode: envio.trim() || null,
        }),
      (valor) => {
        setConexion(valor);
        toast.success("Guardado");
      },
    );
  }

  function encender(activo: boolean) {
    hacer(
      () => encenderSiigoAction(businessId, activo),
      (valor) => {
        setConexion(valor);
        toast.success(activo ? "Los pedidos pagados se facturan en Siigo" : "Siigo apagado");
      },
    );
  }

  async function quitar() {
    if (!(await confirmar({
      titulo: "¿Quitar la conexión con Siigo?",
      detalle: "Los pedidos pagados dejan de facturarse.",
      accion: "Quitar conexión",
      peligro: true,
    }))) return;
    hacer(
      () => borrarSiigoAction(businessId),
      () => {
        setConexion(null);
        setOpciones(null);
        setClave("");
        toast.success("Conexion con Siigo quitada");
      },
    );
  }

  async function traer() {
    if (!(await confirmar({
      titulo: "¿Traer los productos de Siigo?",
      detalle: "Se crean en tu tienda los que todavía no están. No cambia los que ya tienes.",
      accion: "Traer productos",
    }))) return;
    setTraidos(null);
    hacer(() => traerProductosDeSiigoAction(businessId, false), setTraidos);
  }

  const lista = (items: OpcionDeSiigo[] | undefined, valor: string, cambiar: (v: string) => void, id: string) => (
    <SelectNative id={id} value={valor} onChange={(e) => cambiar(e.target.value)} disabled={!opciones}>
      <option value="">{opciones ? "Elige..." : "Leyendo Siigo..."}</option>
      {items?.map((o) => (
        <option key={o.id} value={o.id}>
          {o.nombre}
        </option>
      ))}
    </SelectNative>
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm">
        <p className="font-medium">
          {conexion?.activo
            ? "Cada pedido pagado queda como factura en borrador en Siigo"
            : conexion
              ? "Siigo esta conectado pero apagado"
              : "Siigo no esta conectado"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {conexion ? `${conexion.usuario} · clave ${conexion.pistaDeLaClave}` : "Empieza por el paso 1."}
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <form onSubmit={conectar} className="space-y-4 rounded-xl border border-border bg-background p-5">
        <h2 className="text-sm font-semibold">1. Entra a tu Siigo</h2>
        <p className="text-xs text-muted-foreground">
          En Siigo Nube, en la parte de API o integraciones, un administrador encuentra el usuario y la clave de acceso
          (access key). Copialos aqui.
        </p>
        <fieldset disabled={!puedeCambiar} className="grid gap-4 sm:grid-cols-2">
          <Field label="Usuario de API" htmlFor="siigo-usuario">
            <Input id="siigo-usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} placeholder="correo@tuempresa.com" autoComplete="off" />
          </Field>
          <Field label="Clave de acceso" htmlFor="siigo-clave">
            <Input
              id="siigo-clave"
              type="password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder={conexion ? `Guardada (${conexion.pistaDeLaClave})` : "Access key"}
              autoComplete="off"
            />
          </Field>
        </fieldset>
        {puedeCambiar && (
          <div className="flex justify-end">
            <AdminButton type="submit" loading={pendiente}>
              {conexion ? "Actualizar" : "Conectar"}
            </AdminButton>
          </div>
        )}
      </form>

      {conexion && (
        <form onSubmit={guardarEleccion} className="space-y-4 rounded-xl border border-border bg-background p-5">
          <h2 className="text-sm font-semibold">2. Como se factura</h2>
          <fieldset disabled={!puedeCambiar} className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de factura" htmlFor="siigo-comprobante">
              {lista(opciones?.comprobantes, comprobante, setComprobante, "siigo-comprobante")}
            </Field>
            <Field label="Vendedor" htmlFor="siigo-vendedor">
              {lista(opciones?.vendedores, vendedor, setVendedor, "siigo-vendedor")}
            </Field>
            <Field label="Forma de pago" htmlFor="siigo-pago">
              {lista(opciones?.formasDePago, pago, setPago, "siigo-pago")}
            </Field>
            <Field label="Codigo del envio en Siigo (opcional)" htmlFor="siigo-envio" hint="Sin el, el envio va en las observaciones y no en el total.">
              <Input id="siigo-envio" value={envio} onChange={(e) => setEnvio(e.target.value)} placeholder="ENVIO" autoComplete="off" />
            </Field>
          </fieldset>
          <p className="text-xs text-muted-foreground">El IVA sale de cada producto en Siigo: no hay que elegirlo.</p>
          {puedeCambiar && (
            <div className="flex justify-end">
              <AdminButton type="submit" variant="secondary" loading={pendiente}>
                Guardar
              </AdminButton>
            </div>
          )}
        </form>
      )}

      {conexion && (
        <section className="space-y-3 rounded-xl border border-border bg-background p-5">
          <h2 className="text-sm font-semibold">3. Productos y encendido</h2>
          <p className="text-xs text-muted-foreground">
            Cada producto se reconoce por su codigo: el SKU en fuldu tiene que ser el codigo en Siigo. Un cliente sin
            cedula ni NIT va como consumidor final. Las facturas quedan en borrador: no se envian a la DIAN.
          </p>
          {traidos && (
            <Alert variant={traidos.errores.length ? "error" : "info"}>
              {traidos.creados} productos nuevos, {traidos.yaEstaban} ya estaban
              {traidos.sinPrecio ? `, ${traidos.sinPrecio} sin precio en Siigo` : ""}.
              {traidos.errores.length ? ` No entraron: ${traidos.errores.join(" ")}` : ""}
            </Alert>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {puedeQuitar && (
              <AdminButton type="button" variant="ghost" onClick={quitar} disabled={pendiente}>
                <Trash2 aria-hidden /> Quitar
              </AdminButton>
            )}
            {puedeTraerProductos && (
              <AdminButton type="button" variant="secondary" onClick={traer} disabled={pendiente}>
                <Download aria-hidden /> Traer productos de Siigo
              </AdminButton>
            )}
            {puedeCambiar && (
              <AdminButton type="button" onClick={() => encender(!conexion.activo)} disabled={pendiente || !conexion.completa}>
                <Power aria-hidden /> {conexion.activo ? "Apagar" : "Encender"}
              </AdminButton>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
