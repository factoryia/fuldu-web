"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  crearClienteAction,
  datosComercialesAction,
  editarClienteAction,
  historialDeTipoAction,
  pedidosDelClienteAction,
} from "@/lib/actions/clientes";
import { telefonoLegible } from "@/lib/admin/clientes";
import { cambioDe, fechaDe, viaDe } from "@/lib/admin/tipos-de-cliente";
import { formatCop } from "@/lib/format";
import { ESTADO_PEDIDO_LABEL, origenDelPedido } from "@/lib/pedidos";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type {
  Customer,
  CustomerCity,
  CustomerCommercialDetails,
  CustomerType,
  CustomerTypeAssignment,
  Order,
} from "@/types";

import { DetalleDeSugerencia, type PermisosDeSugerencias } from "./sugerencias-de-tipo-dialog";

type EstadoDelHistorial = { cargando: true } | { error: string } | { filas: CustomerTypeAssignment[] };

/**
 * Las decisiones sobre el tipo de este cliente (V275), de la mas reciente a la
 * mas vieja. Lo registrado no se edita ni se borra desde aqui. Lo anterior a
 * la V275 no se reconstruye: no consta.
 *
 * Con las sugerencias de la IA (V285): su motivo, el fragmento del chat y como
 * terminaron. Una pendiente se puede revisar aqui mismo, con los mismos
 * controles que en Sugerencias de clasificacion.
 */
export function HistorialDeTipo({
  businessId,
  customerId,
  permisosDeSugerencias = { decidir: false, registrar: false },
}: {
  businessId: string;
  customerId: string;
  permisosDeSugerencias?: PermisosDeSugerencias;
}) {
  const [estado, setEstado] = useState<EstadoDelHistorial>({ cargando: true });
  const [version, setVersion] = useState(0);
  const [revisando, setRevisando] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    void historialDeTipoAction(businessId, customerId).then((r) => {
      if (vigente) setEstado(r.ok ? { filas: r.valor } : { error: r.mensaje });
    });
    return () => {
      vigente = false;
    };
  }, [businessId, customerId, version]);

  return (
    <section aria-label="Historial del tipo de cliente" className="mt-6 border-t border-border pt-4">
      <h3 className="text-sm font-medium">Historial del tipo de cliente</h3>
      {"cargando" in estado ? (
        <p className="mt-2 text-xs text-muted-foreground">Cargando...</p>
      ) : "error" in estado ? (
        <Alert variant="error" className="mt-2">
          {estado.error}
        </Alert>
      ) : estado.filas.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Sin cambios de tipo registrados. Los cambios anteriores a que existiera este historial no constan.
        </p>
      ) : (
        <ol className="mt-2 space-y-2">
          {estado.filas.map((a) => (
            <li key={a.id} className="text-sm">
              <span className="tabular-nums text-muted-foreground">{fechaDe(a.createdAt)}</span>
              {" — "}
              <span className="font-medium">{cambioDe(a)}</span>
              {" — "}
              <span>{viaDe(a)}</span>
              {a.decidedByName && <span className="text-muted-foreground"> por {a.decidedByName}</span>}
              {a.reason && <span className="block text-xs text-muted-foreground">{a.reason}</span>}
              {a.origin === "AI" && a.evidence && (
                <span className="block text-xs italic text-muted-foreground">&ldquo;{a.evidence}&rdquo;</span>
              )}
              {a.decisionNote && <span className="block text-xs text-muted-foreground">{a.decisionNote}</span>}
              {a.origin === "AI" && a.status === "PROPOSED" && (
                <div className="mt-1">
                  {revisando === a.id ? (
                    <div className="rounded-xl border border-border p-3">
                      <DetalleDeSugerencia
                        businessId={businessId}
                        sugerenciaId={a.id}
                        permisos={permisosDeSugerencias}
                        onDecidida={() => setVersion((v) => v + 1)}
                      />
                    </div>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setRevisando(a.id)}>
                      {permisosDeSugerencias.decidir ? "Revisar sugerencia" : "Ver sugerencia"}
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

type EstadoDePedidos = { cargando: true } | { error: string } | { filas: Order[] };

/**
 * Los pedidos vinculados a este cliente (V295): los verificados por WhatsApp, por el equipo o por su cuenta. No
 * son los que tienen su telefono escrito: esos no prueban que haya comprado el.
 */
export function PedidosDelCliente({ businessId, customerId }: { businessId: string; customerId: string }) {
  const [estado, setEstado] = useState<EstadoDePedidos>({ cargando: true });

  useEffect(() => {
    let vigente = true;
    void pedidosDelClienteAction(businessId, customerId).then((r) => {
      if (vigente) setEstado(r.ok ? { filas: r.valor } : { error: r.mensaje });
    });
    return () => {
      vigente = false;
    };
  }, [businessId, customerId]);

  return (
    <section aria-label="Pedidos vinculados" className="mt-6 border-t border-border pt-4">
      <h3 className="text-sm font-medium">Pedidos vinculados</h3>
      {"cargando" in estado ? (
        <p className="mt-2 text-xs text-muted-foreground">Cargando...</p>
      ) : "error" in estado ? (
        <Alert variant="error" className="mt-2">
          {estado.error}
        </Alert>
      ) : estado.filas.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Ningun pedido vinculado todavia. Desde Pedidos se puede vincular a mano uno que sea suyo.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {estado.filas.map((p) => (
            <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5 text-sm">
              <span>
                <span className="font-medium">{p.numeroLegible}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {fechaDe(p.createdAt)} · {origenDelPedido(p)}
                  {p.salesMode === "MAYORISTA" ? " · compra mayorista" : ""}
                </span>
              </span>
              <span className="tabular-nums">
                {formatCop(p.totalCents)} · {ESTADO_PEDIDO_LABEL[p.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type EstadoDeLosDatos = { cargando: true } | { error: string } | { filas: CustomerCommercialDetails[] };

/**
 * Lo que el cliente compartio por el chat despues de pagar una compra mayorista (Fase 3 del programa mayorista
 * abierto): correo, NIT o documento, razon social y contacto alterno. Todo es opcional y solo se lee: si hace falta
 * en su ficha, una persona lo copia arriba. Sin nada compartido, la seccion no ocupa sitio.
 */
export function DatosComercialesCompartidos({ businessId, customerId }: { businessId: string; customerId: string }) {
  const [estado, setEstado] = useState<EstadoDeLosDatos>({ cargando: true });

  useEffect(() => {
    let vigente = true;
    void datosComercialesAction(businessId, customerId).then((r) => {
      if (vigente) setEstado(r.ok ? { filas: r.valor } : { error: r.mensaje });
    });
    return () => {
      vigente = false;
    };
  }, [businessId, customerId]);

  if ("cargando" in estado || "error" in estado || estado.filas.length === 0) return null;
  return (
    <section aria-label="Datos comerciales compartidos" className="mt-6 border-t border-border pt-4">
      <h3 className="text-sm font-medium">Datos comerciales compartidos por el cliente</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Los escribio en el chat despues de pagar una compra mayorista. Son opcionales y no cambian su ficha: copialos
        arriba si quieres dejarlos en ella.
      </p>
      <ul className="mt-2 space-y-2">
        {estado.filas.map((d) => (
          <li key={d.orderId} className="text-sm">
            <span className="tabular-nums text-muted-foreground">{fechaDe(d.updatedAt)}</span>
            {d.email && <span> · Correo: {d.email}</span>}
            {d.document && <span> · NIT o documento: {d.document}</span>}
            {d.legalName && <span> · Razon social: {d.legalName}</span>}
            {d.alternateContact && <span> · Contacto alterno: {telefonoLegible(d.alternateContact)}</span>}
            {d.rutMentionedAt && (
              <span className="text-muted-foreground"> · Menciono su RUT el {fechaDe(d.rutMentionedAt)}: el archivo, si lo envio, esta en la conversacion</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Crear o editar un cliente. Solo el nombre es obligatorio; el resto se
 * revisa en el servidor (telefono legible, correo con @, NIT o cedula como
 * texto) y lo que no sirve vuelve con el motivo.
 */
export function ClienteDialog({
  businessId,
  cliente,
  tipos,
  ciudades,
  verHistorial = false,
  verPedidos = false,
  permisosDeSugerencias,
  onClose,
}: {
  businessId: string;
  /** null = uno nuevo. */
  cliente: Customer | null;
  tipos: CustomerType[];
  ciudades: CustomerCity[];
  /** Si quien mira puede ver el historial del tipo (GET_CLIENTES). */
  verHistorial?: boolean;
  /** Si quien mira puede ver los pedidos vinculados al cliente (GET_PEDIDOS, V295). */
  verPedidos?: boolean;
  /** Si puede aprobar o rechazar sugerencias de la IA desde la ficha (V285). */
  permisosDeSugerencias?: PermisosDeSugerencias;
  onClose: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const [nombre, setNombre] = useState(cliente?.name ?? "");
  const [telefono, setTelefono] = useState(cliente?.phone ? telefonoLegible(cliente.phone) : "");
  const [correo, setCorreo] = useState(cliente?.email ?? "");
  const [documento, setDocumento] = useState(cliente?.document ?? "");
  const [direccion, setDireccion] = useState(cliente?.address ?? "");
  const [ciudad, setCiudad] = useState(cliente?.city ?? "");
  const [tipo, setTipo] = useState(cliente?.type?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [faltaNombre, setFaltaNombre] = useState(false);
  const [guardando, startGuardado] = useTransition();

  function guardar() {
    if (!nombre.trim()) {
      setFaltaNombre(true);
      return;
    }
    const datos = {
      name: nombre.trim(),
      phone: telefono.trim() || null,
      email: correo.trim() || null,
      document: documento.trim() || null,
      address: direccion.trim() || null,
      city: ciudad.trim() || null,
      typeId: tipo || null,
    };
    startGuardado(async () => {
      const r = cliente
        ? await editarClienteAction(businessId, cliente.id, datos)
        : await crearClienteAction(businessId, datos);
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      toast(cliente ? "Cliente guardado." : `${r.valor.name} quedo en tus clientes.`, "success");
      router.refresh();
      onClose();
    });
  }

  return (
    <Dialog
      title={cliente ? `Editar a ${cliente.name}` : "Nuevo cliente"}
      description="Solo el nombre es obligatorio."
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" form={`${id}-form`} loading={guardando}>
            {cliente ? "Guardar" : "Crear cliente"}
          </Button>
        </div>
      }
    >
      <form
        id={`${id}-form`}
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          guardar();
        }}
      >
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field
          label="Nombre"
          htmlFor={`${id}-nombre`}
          className="sm:col-span-2"
          error={faltaNombre ? "Escribe el nombre del cliente." : undefined}
        >
          <Input
            value={nombre}
            maxLength={120}
            autoFocus
            onChange={(e) => {
              setNombre(e.target.value);
              setFaltaNombre(false);
            }}
          />
        </Field>
        <Field label="Telefono" htmlFor={`${id}-telefono`} hint="El celular con sus 10 cifras o con el indicativo.">
          <Input value={telefono} inputMode="tel" maxLength={30} onChange={(e) => setTelefono(e.target.value)} />
        </Field>
        <Field label="Correo" htmlFor={`${id}-correo`}>
          <Input value={correo} type="email" maxLength={160} onChange={(e) => setCorreo(e.target.value)} />
        </Field>
        <Field label="NIT o cedula" htmlFor={`${id}-documento`} hint="Se guarda tal cual, con sus ceros.">
          <Input value={documento} maxLength={40} onChange={(e) => setDocumento(e.target.value)} />
        </Field>
        <Field label="Tipo de cliente" htmlFor={`${id}-tipo`}>
          <SelectNative value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Sin tipo</option>
            {tipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label="Direccion" htmlFor={`${id}-direccion`}>
          <Input value={direccion} maxLength={300} onChange={(e) => setDireccion(e.target.value)} />
        </Field>
        <Field label="Ciudad" htmlFor={`${id}-ciudad`}>
          <Input
            value={ciudad}
            maxLength={120}
            list={`${id}-ciudades`}
            onChange={(e) => setCiudad(e.target.value)}
          />
        </Field>
        <datalist id={`${id}-ciudades`}>
          {ciudades.map((c) => (
            <option key={c.key} value={c.name} />
          ))}
        </datalist>
      </form>
      {cliente && verHistorial && <DatosComercialesCompartidos businessId={businessId} customerId={cliente.id} />}
      {cliente && verPedidos && <PedidosDelCliente businessId={businessId} customerId={cliente.id} />}
      {cliente && verHistorial && (
        <HistorialDeTipo
          businessId={businessId}
          customerId={cliente.id}
          permisosDeSugerencias={permisosDeSugerencias}
        />
      )}
    </Dialog>
  );
}
