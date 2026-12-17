"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Check, Pencil, Plus, Search, Send, Trash2, Users, X } from "lucide-react";

import {
  agregarContactoAction,
  contactosDeListaAction,
  crearListaAction,
  quitarContactoAction,
  renombrarContactoAction,
} from "@/lib/actions/listas-de-difusion";
import type { ContactoDeLista, ListaDeDifusion } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImportarLista } from "@/components/plantillas/segmentacion/importar-lista";
import type { SegmentChannel } from "@/types";

/**
 * Las listas de difusion del negocio, en su propia pagina (Pachamama, 30 oct
 * 2026: "esos contactos se pueden ir actualizando"). A la izquierda las listas
 * con cuantos contactos tiene cada una; a la derecha los de la elegida, para
 * agregar uno a mano, cambiarle el nombre (es el {{1}} de la plantilla) o
 * sacarlo de la lista. El Excel se puede volver a subir cuando cambie: suma lo
 * nuevo y no duplica.
 */
export function ListasDeDifusion({
  businessId,
  listas,
  canales,
}: {
  businessId: string;
  listas: ListaDeDifusion[];
  canales: SegmentChannel[];
}) {
  const [elegida, setElegida] = useState<string | null>(listas[0]?.id ?? null);
  const [nueva, setNueva] = useState("");
  const [creando, startCrear] = useTransition();
  // Si la lista elegida ya no esta (se revalido la pagina), la primera.
  const actual = listas.find((l) => l.id === elegida) ?? listas[0] ?? null;

  function crear() {
    const nombre = nueva.trim();
    if (!nombre) return;
    startCrear(async () => {
      const r = await crearListaAction(businessId, nombre);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setNueva("");
      setElegida(r.valor.id);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Tu base de clientes para escribirles con una plantilla. Los contactos quedan en Archivados hasta que
          contesten; cuando cambie la base, vuelve a subir el Excel: suma los nuevos y no duplica.
        </p>
        <div className="flex flex-wrap gap-2">
          <ImportarLista businessId={businessId} canales={canales} />
          <Link
            href="/plantillas?vista=segmentacion"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-accent"
          >
            <Send className="size-4" aria-hidden />
            Escribirles
          </Link>
        </div>
      </div>

      {canales.length === 0 && (
        <Alert variant="warning">
          Conecta un número de WhatsApp (por Meta o por YCloud): las plantillas y las campañas salen por ahí.
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <aside className="space-y-3 rounded-xl border border-border bg-card p-3">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Listas</h2>
          {listas.length === 0 ? (
            <p className="px-1 text-sm text-muted-foreground">Todavía no hay listas. Importa el Excel o crea una.</p>
          ) : (
            <ul className="space-y-1">
              {listas.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    aria-current={actual?.id === l.id ? "true" : undefined}
                    onClick={() => setElegida(l.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                      actual?.id === l.id ? "bg-secondary font-medium" : "hover:bg-accent",
                    )}
                  >
                    <span className="truncate">{l.nombre}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{l.contactos}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="flex gap-1.5 border-t border-border pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              crear();
            }}
          >
            <Input
              aria-label="Nombre de la lista nueva"
              placeholder="Nueva lista"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              className="h-9"
            />
            <Button type="submit" size="sm" variant="secondary" loading={creando} disabled={!nueva.trim()} aria-label="Crear lista">
              <Plus aria-hidden />
            </Button>
          </form>
        </aside>

        {actual ? (
          <ContactosDeLaLista key={actual.id} businessId={businessId} lista={actual} />
        ) : (
          <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
            Elige o crea una lista.
          </div>
        )}
      </div>
    </div>
  );
}

function ContactosDeLaLista({ businessId, lista }: { businessId: string; lista: ListaDeDifusion }) {
  const [contactos, setContactos] = useState<ContactoDeLista[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [agregando, startAgregar] = useTransition();

  // Se cargan al abrir la lista (la pagina trae solo las listas).
  useEffect(() => {
    let vigente = true;
    void contactosDeListaAction(businessId, lista.id).then((r) => {
      if (!vigente) return;
      if (r.ok) setContactos(r.valor);
      else setError(r.message);
    });
    return () => {
      vigente = false;
    };
  }, [businessId, lista.id]);

  const visibles = useMemo(() => {
    const q = sinTildes(busqueda.trim());
    if (!contactos || !q) return contactos ?? [];
    const cifras = q.replace(/\D/g, "");
    return contactos.filter(
      (c) => sinTildes(c.nombre ?? "").includes(q) || (cifras.length >= 3 && c.telefono.includes(cifras)),
    );
  }, [contactos, busqueda]);

  function agregar() {
    startAgregar(async () => {
      const r = await agregarContactoAction(businessId, lista.id, nombre.trim(), telefono.trim());
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setContactos((cs) => [r.valor, ...(cs ?? []).filter((c) => c.conversationId !== r.valor.conversationId)]);
      setNombre("");
      setTelefono("");
    });
  }

  return (
    <section aria-label={`Contactos de ${lista.nombre}`} className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{lista.nombre}</h2>
          <p className="text-xs text-muted-foreground">
            {contactos === null ? "Cargando…" : `${contactos.length} contactos`} · etiqueta «{lista.etiqueta}»
          </p>
        </div>
        <label className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            aria-label="Buscar en la lista"
            placeholder="Buscar nombre o teléfono"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="h-9 w-64 pl-8"
          />
        </label>
      </div>

      <form
        className="flex flex-wrap items-end gap-2 rounded-lg bg-muted/40 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          agregar();
        }}
      >
        <Input
          aria-label="Nombre del contacto"
          placeholder="Nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="h-9 w-48"
        />
        <Input
          aria-label="Teléfono del contacto"
          placeholder="3001234567"
          inputMode="tel"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          className="h-9 w-40"
        />
        <Button type="submit" size="sm" loading={agregando} disabled={!telefono.trim()}>
          <Plus aria-hidden />
          Agregar
        </Button>
      </form>

      {error && <Alert variant="error">{error}</Alert>}

      {contactos !== null && contactos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
          <Users className="size-6" aria-hidden />
          Esta lista no tiene contactos. Agrégalos arriba o importa el Excel.
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {visibles.map((c) => (
            <FilaDeContacto
              key={c.conversationId}
              businessId={businessId}
              listaId={lista.id}
              contacto={c}
              onCambio={(nuevo) =>
                setContactos((cs) => (cs ?? []).map((x) => (x.conversationId === nuevo.conversationId ? nuevo : x)))
              }
              onQuitado={() => setContactos((cs) => (cs ?? []).filter((x) => x.conversationId !== c.conversationId))}
            />
          ))}
          {contactos !== null && visibles.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nadie coincide con «{busqueda}».</li>
          )}
        </ul>
      )}
    </section>
  );
}

function FilaDeContacto({
  businessId,
  listaId,
  contacto,
  onCambio,
  onQuitado,
}: {
  businessId: string;
  listaId: string;
  contacto: ContactoDeLista;
  onCambio: (c: ContactoDeLista) => void;
  onQuitado: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(contacto.nombre ?? "");
  const [ocupado, startOcupado] = useTransition();

  function guardar() {
    startOcupado(async () => {
      const r = await renombrarContactoAction(businessId, listaId, contacto.conversationId, nombre.trim());
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      onCambio(r.valor);
      setEditando(false);
    });
  }

  function quitar() {
    startOcupado(async () => {
      const r = await quitarContactoAction(businessId, listaId, contacto.conversationId);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      onQuitado();
    });
  }

  return (
    <li className={cn("flex flex-wrap items-center gap-3 px-3 py-2", ocupado && "opacity-60")}>
      <div className="min-w-0 flex-1">
        {editando ? (
          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              guardar();
            }}
          >
            <Input
              aria-label={`Nombre de ${contacto.telefono}`}
              value={nombre}
              autoFocus
              onChange={(e) => setNombre(e.target.value)}
              className="h-8 w-56"
            />
            <Button type="submit" size="sm" variant="secondary" aria-label="Guardar nombre" disabled={!nombre.trim()}>
              <Check aria-hidden />
            </Button>
            <Button type="button" size="sm" variant="ghost" aria-label="Cancelar" onClick={() => setEditando(false)}>
              <X aria-hidden />
            </Button>
          </form>
        ) : (
          <p className="truncate text-sm font-medium">{contacto.nombre ?? "Sin nombre"}</p>
        )}
        <p className="text-xs tabular-nums text-muted-foreground">+{contacto.telefono}</p>
      </div>
      <Badge variant={contacto.escribio ? "success" : "neutral"}>
        {contacto.escribio ? "Ha escrito" : "Nunca ha escrito"}
      </Badge>
      {!editando && (
        <div className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={`Cambiar el nombre de ${contacto.nombre ?? contacto.telefono}`}
            onClick={() => setEditando(true)}
          >
            <Pencil aria-hidden />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={`Quitar a ${contacto.nombre ?? contacto.telefono} de la lista`}
            onClick={quitar}
            disabled={ocupado}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      )}
    </li>
  );
}

function sinTildes(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}
