"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil, Plus, Power } from "lucide-react";

import { saveClienteDeTransporteAction } from "@/lib/actions/flota";
import { confirmar } from "@/lib/confirmar";
import { camposDe, DOCUMENTO_DE_CLIENTE, PERSONA } from "@/lib/flota";
import { sinTildes } from "@/lib/sedes";
import { ListaPaginada, TotalesDeFlota } from "@/components/flota/lista-paginada";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import type { ClienteDeTransporte } from "@/types";

const Dos = ({ arriba, abajo }: { arriba: string | null; abajo: string | null }) => (
  <>
    {arriba ?? "—"}
    {abajo && (
      <span className="block max-w-48 truncate text-xs text-muted-foreground" title={abajo}>
        {abajo}
      </span>
    )}
  </>
);

/** Las empresas y personas que contratan el transporte. No se borran: quedan inactivas y sus contratos las siguen nombrando. */
export function ClientesDeFlota({
  businessId,
  clientes,
  puede,
}: {
  businessId: string;
  clientes: readonly ClienteDeTransporte[];
  puede: { crear: boolean; editar: boolean };
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [editando, setEditando] = useState<ClienteDeTransporte | "nuevo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const activos = clientes.filter((c) => c.activo).length;
  const buscado = sinTildes(busqueda.trim());
  // "900123456" encuentra a "900.123.456-7".
  const digitos = buscado.replace(/[^a-z0-9]/g, "");
  const encontrados = clientes.filter(
    (c) =>
      (!estado || c.activo === (estado === "ACTIVO")) &&
      (sinTildes([c.nombre, c.documento, c.ciudad].filter(Boolean).join(" ")).includes(buscado) ||
        (digitos !== "" && c.documento.toLowerCase().replace(/[^a-z0-9]/g, "").includes(digitos))),
  );

  async function cambiarEstado(c: ClienteDeTransporte) {
    if (
      c.activo &&
      !(await confirmar({
        titulo: `Desactivar a ${c.nombre}`,
        detalle: "No se le podrán hacer contratos nuevos. Los que tiene siguen igual.",
        accion: "Desactivar",
      }))
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const { id, ...datos } = c;
      const r = await saveClienteDeTransporteAction(businessId, id, { ...datos, activo: !c.activo });
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <section aria-label="Clientes">
      <TotalesDeFlota
        totales={[
          ["Total", clientes.length],
          ["Activos", activos],
          ["Inactivos", clientes.length - activos],
        ]}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput
          className="min-w-0 sm:flex-1"
          aria-label="Buscar"
          placeholder="Buscar por nombre, NIT o ciudad"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <SelectNative aria-label="Estado" className="sm:w-44" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos</option>
          <option value="ACTIVO">Activos</option>
          <option value="INACTIVO">Inactivos</option>
        </SelectNative>
        {puede.crear && (
          <Button className="h-10" onClick={() => setEditando("nuevo")}>
            <Plus aria-hidden />
            Agregar cliente
          </Button>
        )}
      </div>
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}
      <ListaPaginada
        key={`${buscado}|${estado}`}
        filas={encontrados}
        columnas={["Documento", "Razón social", "Tipo", "Ciudad", "Contacto", "Estado"]}
        vacio={clientes.length ? "Nada coincide con la búsqueda." : "Todavía no hay clientes."}
        celdas={(c) => [
          <span key="d" className="whitespace-nowrap tabular-nums">
            <span className="text-xs text-muted-foreground">{DOCUMENTO_DE_CLIENTE[c.tipoDocumento]}</span> {c.documento}
          </span>,
          <span key="n" className="font-medium">
            {c.nombre}
          </span>,
          PERSONA[c.persona],
          <Dos key="c" arriba={c.ciudad} abajo={c.direccion} />,
          <Dos key="o" arriba={c.contacto} abajo={c.contactoTelefono} />,
          <Badge key="e" variant={c.activo ? "success" : "neutral"}>
            {c.activo ? "Activo" : "Inactivo"}
          </Badge>,
        ]}
        acciones={
          puede.editar
            ? (c) => (
                <>
                  <Button size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={`Editar ${c.nombre}`} onClick={() => setEditando(c)}>
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-muted-foreground"
                    title={c.activo ? "Desactivar" : "Activar"}
                    aria-label={`${c.activo ? "Desactivar" : "Activar"} ${c.nombre}`}
                    disabled={ocupado}
                    onClick={() => cambiarEstado(c)}
                  >
                    <Power aria-hidden />
                  </Button>
                </>
              )
            : undefined
        }
      />
      {editando && (
        <ClienteForm businessId={businessId} cliente={editando === "nuevo" ? null : editando} onCerrar={() => setEditando(null)} />
      )}
    </section>
  );
}

function ClienteForm({
  businessId,
  cliente,
  onCerrar,
}: {
  businessId: string;
  cliente: ClienteDeTransporte | null;
  onCerrar: () => void;
}) {
  const [persona, setPersona] = useState<ClienteDeTransporte["persona"]>(cliente?.persona ?? "JURIDICA");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campo = camposDe(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const r = await saveClienteDeTransporteAction(businessId, cliente?.id ?? null, {
        tipoDocumento: campo("tipoDocumento") as ClienteDeTransporte["tipoDocumento"],
        documento: campo("documento") ?? "",
        nombre: campo("nombre") ?? "",
        persona,
        ciudad: campo("ciudad"),
        direccion: campo("direccion"),
        telefono: campo("telefono"),
        correo: campo("correo"),
        contacto: campo("contacto"),
        contactoTelefono: campo("contactoTelefono"),
        notas: campo("notas"),
        activo: cliente?.activo ?? true,
      });
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={cliente ? "Editar cliente" : "Nuevo cliente"}
      description="La empresa o la persona que contrata el transporte."
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-cliente" loading={guardando}>
            {cliente ? "Guardar cambios" : "Crear cliente"}
          </Button>
        </div>
      }
    >
      <form id="flota-cliente" onSubmit={guardar} aria-label="Cliente" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label="Tipo de documento *" htmlFor="cli-tipo">
          <SelectNative
            name="tipoDocumento"
            defaultValue={cliente?.tipoDocumento ?? "NIT"}
            onChange={(e) => setPersona(e.target.value === "NIT" ? "JURIDICA" : "NATURAL")}
          >
            {Object.entries(DOCUMENTO_DE_CLIENTE).map(([valor, label]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label="Número de documento *" htmlFor="cli-documento">
          <Input className="h-10" name="documento" required minLength={3} maxLength={30} placeholder="900.123.456-7" defaultValue={cliente?.documento ?? ""} />
        </Field>
        <Field label="Razón social o nombre *" htmlFor="cli-nombre" className="sm:col-span-2">
          <Input className="h-10" name="nombre" required maxLength={160} defaultValue={cliente?.nombre ?? ""} />
        </Field>
        <Field label="Tipo de persona" htmlFor="cli-persona">
          <SelectNative value={persona} onChange={(e) => setPersona(e.target.value as ClienteDeTransporte["persona"])}>
            <option value="JURIDICA">Persona jurídica</option>
            <option value="NATURAL">Persona natural</option>
          </SelectNative>
        </Field>
        <Field label="Ciudad" htmlFor="cli-ciudad">
          <Input className="h-10" name="ciudad" maxLength={80} defaultValue={cliente?.ciudad ?? ""} />
        </Field>
        <Field label="Teléfono" htmlFor="cli-telefono">
          <Input className="h-10" name="telefono" type="tel" maxLength={30} defaultValue={cliente?.telefono ?? ""} />
        </Field>
        <Field label="Correo" htmlFor="cli-correo">
          <Input className="h-10" name="correo" type="email" maxLength={160} defaultValue={cliente?.correo ?? ""} />
        </Field>
        <Field label="Dirección" htmlFor="cli-direccion" className="sm:col-span-2">
          <textarea name="direccion" rows={2} maxLength={500} defaultValue={cliente?.direccion ?? ""} className="admin-control h-auto w-full py-2" />
        </Field>
        <Field label="Contacto operativo" htmlFor="cli-contacto" hint="Con quien se coordinan los servicios.">
          <Input className="h-10" name="contacto" maxLength={120} defaultValue={cliente?.contacto ?? ""} />
        </Field>
        <Field label="Teléfono del contacto" htmlFor="cli-contacto-tel">
          <Input className="h-10" name="contactoTelefono" type="tel" maxLength={30} defaultValue={cliente?.contactoTelefono ?? ""} />
        </Field>
        <Field label="Observaciones" htmlFor="cli-notas" className="sm:col-span-2">
          <textarea name="notas" rows={3} maxLength={1000} defaultValue={cliente?.notas ?? ""} className="admin-control h-auto w-full py-2" />
        </Field>
      </form>
    </Dialog>
  );
}
