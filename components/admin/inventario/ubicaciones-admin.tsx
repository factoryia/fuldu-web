"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Plus, Star } from "lucide-react";

import { activarUbicacionesAction, guardarUbicacionAction, hacerPrincipalAction } from "@/lib/actions/ubicaciones";
import type { DatosDeUbicacion } from "@/lib/api";
import { formatNumero } from "@/lib/format";
import { NOMBRE_DE_TIPO } from "@/lib/inventario-de-la-tienda";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { Branch, TipoDeUbicacion, UbicacionDeInventario, UbicacionesDelNegocio } from "@/types";

const AYUDA_DE_TIPO: Record<TipoDeUbicacion, string> = {
  STORE: "Una tienda fisica que atiende clientes.",
  WAREHOUSE: "Guarda mercancia; por defecto no vende en linea.",
  VIRTUAL: "Sin lugar fisico: un canal (Redes sociales) o mercancia en transito.",
};

/** Crear o cambiar una ubicacion. */
function UbicacionDialog({
  businessId,
  ubicacion,
  sedes,
  onClose,
  onGuardada,
}: {
  businessId: string;
  ubicacion: UbicacionDeInventario | null;
  sedes: Branch[];
  onClose: () => void;
  onGuardada: () => void;
}) {
  const [nombre, setNombre] = useState(ubicacion?.nombre ?? "");
  const [tipo, setTipo] = useState<TipoDeUbicacion>(ubicacion?.tipo ?? "STORE");
  const [sede, setSede] = useState(ubicacion?.sedeId ?? "");
  const [enLinea, setEnLinea] = useState(ubicacion?.vendeEnLinea ?? true);
  const [prioridad, setPrioridad] = useState(String(ubicacion?.prioridad ?? 100));
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prioridadValida = /^\d{1,7}$/.test(prioridad.trim());

  async function guardar() {
    if (!nombre.trim() || !prioridadValida) return;
    setEnviando(true);
    setError(null);
    const datos: DatosDeUbicacion = {
      name: nombre.trim(),
      kind: tipo,
      branchId: sede || null,
      sellsOnline: enLinea,
      dispatchPriority: Number(prioridad),
    };
    const r = await guardarUbicacionAction(businessId, ubicacion?.id ?? null, datos);
    setEnviando(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    onGuardada();
    onClose();
  }

  return (
    <Dialog
      title={ubicacion ? "Editar ubicacion" : "Nueva ubicacion"}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="secondary" onClick={onClose} disabled={enviando}>
            Cancelar
          </AdminButton>
          <AdminButton onClick={guardar} disabled={!nombre.trim() || !prioridadValida} loading={enviando}>
            Guardar
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Nombre" htmlFor="ub-nombre">
          <Input id="ub-nombre" value={nombre} maxLength={120} onChange={(e) => setNombre(e.target.value)} autoFocus />
        </Field>
        <Field label="Tipo" htmlFor="ub-tipo" hint={AYUDA_DE_TIPO[tipo]}>
          <SelectNative
            id="ub-tipo"
            value={tipo}
            onChange={(e) => {
              const t = e.target.value as TipoDeUbicacion;
              setTipo(t);
              // Al crear, una bodega no vende en linea salvo que se diga.
              if (!ubicacion) setEnLinea(t !== "WAREHOUSE");
            }}
          >
            {(Object.keys(NOMBRE_DE_TIPO) as TipoDeUbicacion[]).map((t) => (
              <option key={t} value={t}>
                {NOMBRE_DE_TIPO[t]}
              </option>
            ))}
          </SelectNative>
        </Field>
        {sedes.length > 0 && (
          <Field label="Sede comercial" htmlFor="ub-sede" hint="Opcional. Una sede tiene direccion para el agente; una ubicacion tiene existencias.">
            <SelectNative id="ub-sede" value={sede} onChange={(e) => setSede(e.target.value)}>
              <option value="">Sin sede</option>
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.city})
                </option>
              ))}
            </SelectNative>
          </Field>
        )}
        <label className="flex items-start gap-2 text-sm">
          <Checkbox checked={enLinea} onChange={(e) => setEnLinea(e.currentTarget.checked)} aria-label="Vende en linea" />
          <span>
            <span className="font-medium">Vende en linea</span>
            <span className="block text-xs text-muted-foreground">
              Sus unidades cuentan para la tienda, el agente y los sitios. Las ventas en linea salen de aqui.
            </span>
          </span>
        </label>
        <Field label="Prioridad de despacho" htmlFor="ub-prioridad" hint="Una venta en linea sale primero de la principal y despues por prioridad (menor primero).">
          <Input id="ub-prioridad" type="number" min={0} value={prioridad} onChange={(e) => setPrioridad(e.target.value)} />
        </Field>
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}

/**
 * Tienda > Inventario > Ubicaciones.
 *
 * Sin ubicaciones, se ofrece activarlas: lo que hay hoy de cada producto pasa
 * entero a la principal (se reparte, no se suma). Con ellas, la lista: cuanto
 * hay en cada una, cual vende en linea, cual es la principal. Una ubicacion no
 * se borra: se desactiva, y solo sin unidades.
 */
export function UbicacionesAdmin({
  businessId,
  ubicaciones,
  sedes,
  delNegocio,
  puedeCrear,
  puedeCambiar,
}: {
  businessId: string;
  ubicaciones: UbicacionesDelNegocio;
  sedes: Branch[];
  /** false si el stock lo manda Lucia: solo se mira. */
  delNegocio: boolean;
  puedeCrear: boolean;
  puedeCambiar: boolean;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<UbicacionDeInventario | "nueva" | null>(null);
  const [nombrePrincipal, setNombrePrincipal] = useState("Principal");
  const [tipoPrincipal, setTipoPrincipal] = useState<TipoDeUbicacion>("STORE");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Si las ubicaciones quedaron viejas (Lucia mando el stock despues), se reactivan sobre la principal de siempre.
  const principalDeAntes = ubicaciones.viejas ? ubicaciones.lista.find((u) => u.principal) : undefined;

  async function activar() {
    const nombre = principalDeAntes?.nombre ?? nombrePrincipal.trim();
    if (!nombre || enviando) return;
    setEnviando(true);
    setError(null);
    const r = await activarUbicacionesAction(businessId, {
      name: nombre,
      kind: principalDeAntes?.tipo ?? tipoPrincipal,
    });
    setEnviando(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    router.refresh();
  }

  async function cambiar(u: UbicacionDeInventario, cambio: Partial<DatosDeUbicacion>) {
    setError(null);
    const r = await guardarUbicacionAction(businessId, u.id, {
      name: u.nombre,
      kind: u.tipo,
      branchId: u.sedeId,
      sellsOnline: u.vendeEnLinea,
      dispatchPriority: u.prioridad,
      ...cambio,
    });
    if (!r.ok) {
      setError(r.message);
      return;
    }
    router.refresh();
  }

  async function principal(u: UbicacionDeInventario) {
    setError(null);
    const r = await hacerPrincipalAction(businessId, u.id);
    if (!r.ok) setError(r.message);
    else router.refresh();
  }

  if (!ubicaciones.activas && ubicaciones.viejas) {
    return (
      <div className="mt-6 max-w-2xl rounded-xl border border-border bg-background p-6">
        <MapPin className="size-6 text-muted-foreground" aria-hidden />
        <h2 className="mt-3 text-base font-semibold">Las existencias por ubicacion quedaron viejas</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Lucia mando el stock de este negocio despues de activar las ubicaciones, asi que lo que dicen{" "}
          {formatNumero(ubicaciones.lista.length)} ubicaciones es de antes. Mientras tanto se lleva el stock general. Al
          reactivarlas, lo que hay hoy de cada producto pasa a la principal
          {principalDeAntes ? ` (${principalDeAntes.nombre})` : ""} y las demas quedan en 0; despues puedes contar o
          importar lo de cada una. La historia no se borra.
        </p>
        {puedeCrear && delNegocio ? (
          <AdminButton className="mt-4" onClick={activar} loading={enviando}>
            Reactivar ubicaciones
          </AdminButton>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {delNegocio ? "Pide a quien administra el inventario que las reactive." : "El stock de este negocio lo manda Lucia."}
          </p>
        )}
        {error && <Alert variant="error" className="mt-4">{error}</Alert>}
      </div>
    );
  }

  if (!ubicaciones.activas) {
    return (
      <div className="mt-6 max-w-2xl rounded-xl border border-border bg-background p-6">
        <MapPin className="size-6 text-muted-foreground" aria-hidden />
        <h2 className="mt-3 text-base font-semibold">Llevar el stock por ubicacion</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Para negocios con varias tiendas o bodegas: cada producto tendra su cantidad en cada lugar, podras trasladar
          mercancia entre ellos y elegir cuales venden en linea. Lo que hay hoy de cada producto pasa entero a la
          ubicacion principal: nada se duplica.
        </p>
        {puedeCrear && delNegocio ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <Field label="Nombre de la principal" htmlFor="principal-nombre">
              <Input id="principal-nombre" value={nombrePrincipal} onChange={(e) => setNombrePrincipal(e.target.value)} />
            </Field>
            <Field label="Tipo" htmlFor="principal-tipo">
              <SelectNative id="principal-tipo" value={tipoPrincipal} onChange={(e) => setTipoPrincipal(e.target.value as TipoDeUbicacion)}>
                <option value="STORE">Tienda</option>
                <option value="VIRTUAL">Virtual</option>
              </SelectNative>
            </Field>
            <AdminButton onClick={activar} loading={enviando} disabled={!nombrePrincipal.trim()}>
              Activar ubicaciones
            </AdminButton>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {delNegocio ? "Pide a quien administra el inventario que las active." : "El stock de este negocio lo manda Lucia."}
          </p>
        )}
        {error && <Alert variant="error" className="mt-4">{error}</Alert>}
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      {editando && (
        <UbicacionDialog
          businessId={businessId}
          ubicacion={editando === "nueva" ? null : editando}
          sedes={sedes}
          onClose={() => setEditando(null)}
          onGuardada={() => router.refresh()}
        />
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Lo que se vende en linea es la suma de las ubicaciones activas que venden en linea.
        </p>
        {puedeCrear && delNegocio && (
          <AdminButton onClick={() => setEditando("nueva")}>
            <Plus className="size-4" aria-hidden />
            Nueva ubicacion
          </AdminButton>
        )}
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="relative overflow-hidden rounded-xl border border-border bg-background">
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Ubicacion</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Vende en linea</TableHeaderCell>
              <TableHeaderCell className="text-right">Productos</TableHeaderCell>
              <TableHeaderCell className="text-right">Unidades</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell className="text-right">
                <span className="sr-only">Acciones</span>
              </TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {ubicaciones.lista.map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  <Link href={`/admin/inventario/ubicaciones/${u.id}`} className="font-medium hover:underline">
                    {u.nombre}
                  </Link>
                  {u.principal && (
                    <span className="ml-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Star className="size-3" aria-hidden />
                      Principal
                    </span>
                  )}
                </TableCell>
                <TableCell>{NOMBRE_DE_TIPO[u.tipo]}</TableCell>
                <TableCell>{u.vendeEnLinea ? `Si (prioridad ${u.prioridad})` : "No"}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumero(u.productos)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumero(u.unidades)}</TableCell>
                <TableCell>
                  <StatusBadge tone={u.activa ? "active" : "inactive"} />
                </TableCell>
                <TableCell className="text-right">
                  {puedeCambiar && delNegocio && (
                    <div className="flex justify-end gap-1">
                      <AdminButton variant="ghost" size="sm" onClick={() => setEditando(u)} aria-label={`Editar ${u.nombre}`}>
                        Editar
                      </AdminButton>
                      {!u.principal && u.activa && (
                        <AdminButton variant="ghost" size="sm" onClick={() => principal(u)} aria-label={`Hacer principal ${u.nombre}`}>
                          Hacer principal
                        </AdminButton>
                      )}
                      {!u.principal && (
                        <AdminButton
                          variant="ghost"
                          size="sm"
                          onClick={() => cambiar(u, { active: !u.activa })}
                          aria-label={`${u.activa ? "Desactivar" : "Activar"} ${u.nombre}`}
                        >
                          {u.activa ? "Desactivar" : "Activar"}
                        </AdminButton>
                      )}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
