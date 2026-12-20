"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, ScrollText, ShieldCheck, Sparkles, Trash2 } from "lucide-react";

import { actualizarTipoAction, borrarTipoAction, crearTipoAction } from "@/lib/actions/clientes";
import {
  AYUDA_DEL_CRITERIO,
  etiquetaDelModo,
  hablaDeMontos,
  modoDe,
  MODOS,
} from "@/lib/admin/tipos-de-cliente";
import { LARGO_MAXIMO_DEL_CRITERIO, largoDelCriterio } from "@/lib/criterio-de-etiquetas";
import { formatNumero } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { CustomerType, ModoDeClasificacion } from "@/types";

type Configuracion = {
  nombre: string;
  criterio: string;
  modo: ModoDeClasificacion;
  exigeAutorizacion: boolean;
};

/**
 * Nombre, criterio, modo y si exige autorizacion: el mismo formulario para
 * crear y para editar. Nada de esto le cambia el tipo a un cliente ni un
 * precio: en Sugerencia la IA solo PROPONE, y cada propuesta la aprueba o la
 * rechaza una persona (V285).
 */
function EditorDeTipo({
  inicial,
  textoDelBoton,
  trabajando,
  onGuardar,
  onCancelar,
}: {
  inicial: Configuracion;
  textoDelBoton: string;
  trabajando: boolean;
  onGuardar: (c: Configuracion) => void;
  onCancelar?: () => void;
}) {
  const id = useId();
  const [nombre, setNombre] = useState(inicial.nombre);
  const [criterio, setCriterio] = useState(inicial.criterio);
  const [modo, setModo] = useState<ModoDeClasificacion>(inicial.modo);
  const [exigeAutorizacion, setExigeAutorizacion] = useState(inicial.exigeAutorizacion);
  const largo = largoDelCriterio(criterio);
  const sobra = largo > LARGO_MAXIMO_DEL_CRITERIO;
  const montos = hablaDeMontos(criterio);

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onGuardar({ nombre: nombre.trim(), criterio, modo, exigeAutorizacion });
      }}
    >
      <div className="space-y-1.5">
        <label htmlFor={`${id}-nombre`} className="text-sm font-medium leading-none">
          Nombre del tipo
        </label>
        <Input
          id={`${id}-nombre`}
          value={nombre}
          maxLength={60}
          placeholder="Mayorista"
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-criterio`} className="text-sm font-medium leading-none">
          Criterio de clasificacion <span className="font-normal text-muted-foreground">(opcional)</span>
        </label>
        <textarea
          id={`${id}-criterio`}
          rows={4}
          value={criterio}
          placeholder="Cliente que mantiene una relacion de distribucion o reventa y cumplio los requisitos de autorizacion mayorista. Manifestar intencion de revender no equivale a estar autorizado."
          aria-describedby={`${id}-ayuda ${id}-largo`}
          aria-invalid={sobra || undefined}
          onChange={(e) => setCriterio(e.target.value)}
          className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-[invalid=true]:border-destructive"
        />
        <div className="flex items-start justify-between gap-3 text-xs">
          <p id={`${id}-ayuda`} className="text-muted-foreground">
            {AYUDA_DEL_CRITERIO}
          </p>
          <p id={`${id}-largo`} className={cn("shrink-0 tabular-nums", sobra ? "text-destructive" : "text-muted-foreground")}>
            {largo}/{LARGO_MAXIMO_DEL_CRITERIO}
          </p>
        </div>
        {montos && (
          <Alert variant="warning">
            Este criterio parece decidir por dinero o por cantidades. El tipo de cliente no se determina por
            lo que gasta, por el valor del pedido ni por cuantas unidades compra: una compra grande puede seguir
            siendo al detal. Describe la relacion comercial (por ejemplo, una autorizacion o un contrato).
          </Alert>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium leading-none">Modo de clasificacion</legend>
        {MODOS.map((m) => (
          <label
            key={m.valor}
            className={cn(
              "flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm",
              m.disponible ? "cursor-pointer" : "cursor-not-allowed opacity-60",
            )}
          >
            <input
              type="radio"
              name={`${id}-modo`}
              value={m.valor}
              checked={modo === m.valor}
              disabled={!m.disponible}
              onChange={() => m.valor !== "AUTO" && setModo(m.valor)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="font-medium">{m.nombre}</span>
              <span className="block text-xs text-muted-foreground">{m.explicacion}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm">
        <input
          type="checkbox"
          checked={exigeAutorizacion}
          onChange={(e) => setExigeAutorizacion(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        <span>
          <span className="font-medium">Exige una autorizacion comercial</span>
          <span className="block text-xs text-muted-foreground">
            Por ejemplo, un registro mayorista o un contrato de distribucion. Para aprobar una sugerencia de este
            tipo, alguien de tu equipo tendra que confirmar que la autorizacion se verifico: fuldu no la comprueba
            leyendo el chat.
          </span>
        </span>
      </label>

      <div className="flex justify-end gap-2">
        {onCancelar && (
          <Button type="button" variant="secondary" onClick={onCancelar}>
            Cancelar
          </Button>
        )}
        <Button type="submit" loading={trabajando} disabled={!nombre.trim() || sobra}>
          {textoDelBoton}
        </Button>
      </div>
    </form>
  );
}

const VACIO: Configuracion = { nombre: "", criterio: "", modo: "OFF", exigeAutorizacion: false };

/**
 * Los tipos de cliente del negocio: crear, configurar (nombre, criterio y modo)
 * y eliminar.
 *
 * Un tipo con clientes se puede eliminar, pero se dice a cuantos se les quita
 * antes de hacerlo. Sin permiso de cambiar tipos, la lista se ve y nada mas.
 */
export function TiposDeClienteDialog({
  businessId,
  tipos: iniciales,
  permisos,
  onClose,
}: {
  businessId: string;
  tipos: CustomerType[];
  permisos: { crear: boolean; editar: boolean; borrar: boolean };
  onClose: () => void;
}) {
  const router = useRouter();
  const [tipos, setTipos] = useState(iniciales);
  const [creando, setCreando] = useState(false);
  // La version cambia al crear: el editor vuelve vacio para el siguiente.
  const [version, setVersion] = useState(0);
  const [editando, setEditando] = useState<string | null>(null);
  const [borrando, setBorrando] = useState<CustomerType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, startTrabajo] = useTransition();
  const ordenar = (lista: CustomerType[]) => [...lista].sort((a, b) => a.name.localeCompare(b.name, "es"));

  function crear(c: Configuracion) {
    if (!c.nombre) {
      setError("Escribe el nombre del tipo.");
      return;
    }
    startTrabajo(async () => {
      const r = await crearTipoAction(businessId, c.nombre, {
        criterio: c.criterio,
        modo: c.modo,
        exigeAutorizacion: c.exigeAutorizacion,
      });
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      setError(null);
      setCreando(false);
      setVersion((v) => v + 1);
      setTipos((t) => ordenar([...t, r.valor]));
      router.refresh();
    });
  }

  function guardar(id: string, c: Configuracion) {
    if (!c.nombre) {
      setError("El tipo necesita un nombre.");
      return;
    }
    startTrabajo(async () => {
      const r = await actualizarTipoAction(businessId, id, c);
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      setError(null);
      setEditando(null);
      setTipos((t) => ordenar(t.map((x) => (x.id === id ? r.valor : x))));
      toast("Tipo guardado. Ningun cliente cambio de tipo.", "success");
      router.refresh();
    });
  }

  function borrar(tipo: CustomerType) {
    startTrabajo(async () => {
      const r = await borrarTipoAction(businessId, tipo.id, tipo.customers > 0);
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      setError(null);
      setBorrando(null);
      setTipos((t) => t.filter((x) => x.id !== tipo.id));
      toast(
        r.valor.unassignedCustomers > 0
          ? `Tipo eliminado. ${formatNumero(r.valor.unassignedCustomers)} clientes quedaron sin tipo.`
          : "Tipo eliminado.",
        "success",
      );
      router.refresh();
    });
  }

  return (
    <Dialog
      title="Tipos de clientes"
      description="Clasifica a tus clientes (por ejemplo Mayorista, Detal o Distribuidor). Cada cliente puede tener un tipo o ninguno. El criterio describe la relacion comercial de cada tipo; el monto o la cantidad que compra alguien no lo deciden."
      onClose={onClose}
      size="lg"
    >
      <div className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {permisos.crear &&
          (creando ? (
            <div className="rounded-xl border border-border p-3">
              <EditorDeTipo
                key={version}
                inicial={VACIO}
                textoDelBoton="Agregar"
                trabajando={trabajando && creando}
                onGuardar={crear}
                onCancelar={() => setCreando(false)}
              />
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                setError(null);
                setEditando(null);
                setBorrando(null);
                setCreando(true);
              }}
            >
              Nuevo tipo
            </Button>
          ))}

        {tipos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Todavia no hay tipos de cliente.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {tipos.map((t) => {
              const criterio = t.criteria?.trim() ? t.criteria : null;
              const modo = modoDe(t);
              return (
                <li key={t.id} className="px-3 py-2 text-sm">
                  {editando === t.id ? (
                    <EditorDeTipo
                      inicial={{
                        nombre: t.name,
                        criterio: t.criteria ?? "",
                        modo,
                        exigeAutorizacion: t.requiresAuthorization ?? false,
                      }}
                      textoDelBoton="Guardar"
                      trabajando={trabajando}
                      onGuardar={(c) => guardar(t.id, c)}
                      onCancelar={() => setEditando(null)}
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="min-w-0 truncate font-medium">{t.name}</span>
                        {criterio && (
                          <Badge className="shrink-0" title="Tiene criterio de clasificacion">
                            <ScrollText className="size-3" aria-hidden />
                            Criterio
                          </Badge>
                        )}
                        <Badge className="shrink-0" title="Modo de clasificacion">
                          {modo === "SUGGEST" && <Sparkles className="size-3" aria-hidden />}
                          {etiquetaDelModo(modo)}
                        </Badge>
                        {t.requiresAuthorization && (
                          <Badge className="shrink-0" title="Aprobar una sugerencia de este tipo pide confirmar la autorizacion">
                            <ShieldCheck className="size-3" aria-hidden />
                            Exige autorizacion
                          </Badge>
                        )}
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                          {t.customers === 1 ? "1 cliente" : `${formatNumero(t.customers)} clientes`}
                        </span>
                        {permisos.editar && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Editar ${t.name}`}
                            onClick={() => {
                              setError(null);
                              setBorrando(null);
                              setCreando(false);
                              setEditando(t.id);
                            }}
                          >
                            <Pencil aria-hidden />
                          </Button>
                        )}
                        {permisos.borrar && (t.customers === 0 || permisos.editar) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Eliminar ${t.name}`}
                            onClick={() => {
                              setError(null);
                              setEditando(null);
                              setBorrando(t);
                            }}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        )}
                      </div>
                      {criterio && (
                        // Dos lineas y el resto en el title: un criterio largo no
                        // desarma la fila.
                        <p
                          className="mt-1 line-clamp-2 whitespace-pre-line break-words text-xs text-muted-foreground"
                          title={criterio}
                        >
                          {criterio}
                        </p>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {tipos.some((t) => modoDe(t) === "SUGGEST") && (
          <p className="text-xs text-muted-foreground">
            En los tipos en Sugerencia, la IA puede proponer el tipo de un cliente cuando una conversacion de
            WhatsApp lo sostenga. Ninguna sugerencia cambia un tipo ni un precio: las apruebas o las rechazas en
            Sugerencias de clasificacion. Solo aparecen si el clasificador esta habilitado para tu negocio.
          </p>
        )}

        {borrando && (
          <Alert variant="warning" title={`Eliminar "${borrando.name}"`}>
            <p>
              {borrando.customers > 0
                ? `${formatNumero(borrando.customers)} ${
                    borrando.customers === 1 ? "cliente tiene" : "clientes tienen"
                  } este tipo: quedaran sin tipo. Los clientes no se eliminan.`
                : "Ningun cliente lo tiene."}
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="destructive" loading={trabajando} onClick={() => borrar(borrando)}>
                Eliminar el tipo
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setBorrando(null)}>
                Cancelar
              </Button>
            </div>
          </Alert>
        )}

        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
