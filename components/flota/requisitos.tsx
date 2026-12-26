"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { deleteRequisitoAction, saveRequisitoAction } from "@/lib/actions/flota";
import { confirmar } from "@/lib/confirmar";
import { camposDe, EXIGE, LISTA_DE_EXIGENCIA, TIPO_CONTRATO } from "@/lib/flota";
import { sinTildes } from "@/lib/sedes";
import { ListaPaginada } from "@/components/flota/lista-paginada";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Tabs } from "@/components/ui/tabs";
import type { ClienteDeTransporte, Contrato, ElementoDeCatalogo, ExigenciaDeServicio, RequisitoDeServicio, TipoDeContrato } from "@/types";

/** De quien es un requisito. */
type Alcance = "CLIENTE" | "CONTRATO" | "TIPO";

const ALCANCE: Record<Alcance, { pestana: string; label: string }> = {
  CLIENTE: { pestana: "Por cliente", label: "Cliente" },
  CONTRATO: { pestana: "Por contrato", label: "Contrato" },
  TIPO: { pestana: "Por tipo de servicio", label: "Tipo de servicio" },
};
const alcanceDe = (r: RequisitoDeServicio): Alcance => (r.clienteId ? "CLIENTE" : r.contratoId ? "CONTRATO" : "TIPO");

type Opcion = { valor: string; label: string; activo: boolean };

/** Lo que tienen que cumplir el vehiculo y el conductor para un servicio. */
export function RequisitosDeFlota({
  businessId,
  requisitos,
  clientes,
  contratos,
  catalogo,
  puedeEditar,
}: {
  businessId: string;
  requisitos: readonly RequisitoDeServicio[];
  clientes: readonly ClienteDeTransporte[];
  contratos: readonly Contrato[];
  catalogo: readonly ElementoDeCatalogo[];
  puedeEditar: boolean;
}) {
  const [alcance, setAlcance] = useState<Alcance>("CLIENTE");
  const [busqueda, setBusqueda] = useState("");
  const [editando, setEditando] = useState<RequisitoDeServicio | "nuevo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const opciones = useMemo<Record<Alcance, Opcion[]>>(() => {
    const nombres = new Map(clientes.map((c) => [c.id, c.nombre]));
    return {
      CLIENTE: clientes.map((c) => ({ valor: c.id, label: c.nombre, activo: c.activo })),
      CONTRATO: contratos.map((c) => ({
        valor: c.id,
        label: `${c.numero} · ${nombres.get(c.clienteId) ?? ""}`,
        activo: c.estado === "ACTIVO",
      })),
      TIPO: Object.entries(TIPO_CONTRATO).map(([valor, label]) => ({ valor, label, activo: true })),
    };
  }, [clientes, contratos]);

  const deQuien = (r: RequisitoDeServicio) =>
    opciones[alcanceDe(r)].find((o) => o.valor === (r.clienteId ?? r.contratoId ?? r.tipoServicio))?.label ?? "—";
  const detalle = (r: RequisitoDeServicio) => catalogo.find((e) => e.id === r.elementoId)?.nombre ?? null;

  const buscado = sinTildes(busqueda.trim());
  const encontrados = requisitos.filter(
    (r) =>
      alcanceDe(r) === alcance &&
      sinTildes([deQuien(r), EXIGE[r.exige], detalle(r), r.mensaje].filter(Boolean).join(" ")).includes(buscado),
  );

  async function quitar(r: RequisitoDeServicio) {
    const si = await confirmar({
      titulo: "Quitar requisito",
      detalle: `${EXIGE[r.exige]}, de ${deQuien(r)}. No se puede deshacer.`,
      accion: "Quitar",
      peligro: true,
    });
    if (!si) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteRequisitoAction(businessId, r.id);
      if (!res.ok) setError(res.message);
    });
  }

  return (
    <section aria-label="Requisitos">
      <p className="mb-4 text-sm text-muted-foreground">
        Lo que deben cumplir el vehículo y el conductor para prestar un servicio. Lo del vehículo se revisa en cada contrato; lo del
        conductor, al programar el servicio.
      </p>
      <Tabs
        className="mb-4 overflow-x-auto"
        tabs={(Object.keys(ALCANCE) as Alcance[]).map((id) => ({ id, label: ALCANCE[id].pestana }))}
        active={alcance}
        onChange={(id) => setAlcance(id as Alcance)}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput
          className="min-w-0 sm:flex-1"
          aria-label="Buscar"
          placeholder="Buscar requisito"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        {puedeEditar && (
          <Button className="h-10" onClick={() => setEditando("nuevo")}>
            <Plus aria-hidden />
            Agregar requisito
          </Button>
        )}
      </div>
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}
      <ListaPaginada
        key={`${alcance}|${buscado}`}
        filas={encontrados}
        columnas={[ALCANCE[alcance].label, "Requisito", "Detalle", "Severidad", "Estado"]}
        vacio={buscado ? "Nada coincide con la búsqueda." : "Todavía no hay requisitos aquí."}
        celdas={(r) => [
          <span key="q" className="font-medium">
            {deQuien(r)}
          </span>,
          <span key="r">
            {EXIGE[r.exige]}
            {r.mensaje && <span className="block max-w-72 text-xs text-muted-foreground">{r.mensaje}</span>}
          </span>,
          detalle(r) ?? "—",
          <Badge key="s" variant={r.bloquea ? "danger" : "warning"}>
            {r.bloquea ? "Bloqueante" : "Advertencia"}
          </Badge>,
          <Badge key="e" variant={r.activo ? "success" : "neutral"}>
            {r.activo ? "Activo" : "Apagado"}
          </Badge>,
        ]}
        acciones={
          puedeEditar
            ? (r) => (
                <>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-muted-foreground"
                    aria-label={`Editar ${EXIGE[r.exige]} de ${deQuien(r)}`}
                    onClick={() => setEditando(r)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-muted-foreground"
                    aria-label={`Quitar ${EXIGE[r.exige]} de ${deQuien(r)}`}
                    disabled={ocupado}
                    onClick={() => quitar(r)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </>
              )
            : undefined
        }
      />
      {editando && (
        <RequisitoForm
          businessId={businessId}
          requisito={editando === "nuevo" ? null : editando}
          alcanceInicial={alcance}
          opciones={opciones}
          catalogo={catalogo}
          onCerrar={() => setEditando(null)}
          onGuardado={(a) => {
            setAlcance(a);
            setEditando(null);
          }}
        />
      )}
    </section>
  );
}

function RequisitoForm({
  businessId,
  requisito,
  alcanceInicial,
  opciones,
  catalogo,
  onCerrar,
  onGuardado,
}: {
  businessId: string;
  requisito: RequisitoDeServicio | null;
  alcanceInicial: Alcance;
  opciones: Record<Alcance, Opcion[]>;
  catalogo: readonly ElementoDeCatalogo[];
  onCerrar: () => void;
  onGuardado: (alcance: Alcance) => void;
}) {
  const [alcance, setAlcance] = useState<Alcance>(requisito ? alcanceDe(requisito) : alcanceInicial);
  const [quien, setQuien] = useState<string>(requisito?.clienteId ?? requisito?.contratoId ?? requisito?.tipoServicio ?? "");
  const [exige, setExige] = useState<ExigenciaDeServicio>(requisito?.exige ?? "GPS");
  const [elemento, setElemento] = useState(requisito?.elementoId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  const lista = LISTA_DE_EXIGENCIA[exige];

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campo = camposDe(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const r = await saveRequisitoAction(businessId, requisito?.id ?? null, {
        clienteId: alcance === "CLIENTE" ? quien : null,
        contratoId: alcance === "CONTRATO" ? quien : null,
        tipoServicio: alcance === "TIPO" ? (quien as TipoDeContrato) : null,
        exige,
        elementoId: lista ? elemento : null,
        bloquea: campo("severidad") === "BLOQUEA",
        mensaje: campo("mensaje"),
        activo: campo("activo") != null,
      });
      if (r.ok) onGuardado(alcance);
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={requisito ? "Editar requisito" : "Agregar requisito"}
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-requisito" loading={guardando}>
            Guardar
          </Button>
        </div>
      }
    >
      <form id="flota-requisito" onSubmit={guardar} aria-label="Requisito" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label="Aplica a" htmlFor="req-alcance">
          <SelectNative
            value={alcance}
            onChange={(e) => {
              setAlcance(e.target.value as Alcance);
              setQuien("");
            }}
          >
            {Object.entries(ALCANCE).map(([valor, { label }]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label={`${ALCANCE[alcance].label} *`} htmlFor="req-quien">
          <SelectNative required value={quien} onChange={(e) => setQuien(e.target.value)}>
            <option value="">Selecciona</option>
            {opciones[alcance]
              .filter((o) => o.activo || o.valor === quien)
              .map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.label}
                </option>
              ))}
          </SelectNative>
        </Field>
        <Field label="Qué se exige" htmlFor="req-exige" className={lista ? undefined : "sm:col-span-2"}>
          <SelectNative
            value={exige}
            onChange={(e) => {
              setExige(e.target.value as ExigenciaDeServicio);
              setElemento("");
            }}
          >
            {Object.entries(EXIGE).map(([valor, label]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </SelectNative>
        </Field>
        {lista && (
          <Field label={lista === "CURSO" ? "Curso *" : "Tipo de GPS *"} htmlFor="req-elemento">
            <SelectNative required value={elemento} onChange={(e) => setElemento(e.target.value)}>
              <option value="">Selecciona</option>
              {catalogo
                .filter((e) => e.clase === lista && (e.activo || e.id === elemento))
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
            </SelectNative>
          </Field>
        )}
        <Field label="Severidad" htmlFor="req-severidad" className="sm:col-span-2">
          <SelectNative name="severidad" defaultValue={requisito?.bloquea ? "BLOQUEA" : "ADVIERTE"}>
            <option value="ADVIERTE">Advertencia: avisa, pero deja asignar</option>
            <option value="BLOQUEA">Bloqueante: no deja asignar</option>
          </SelectNative>
        </Field>
        <Field label="Mensaje" htmlFor="req-mensaje" className="sm:col-span-2" hint="Lo que verá quien asigna si no se cumple.">
          <textarea name="mensaje" rows={2} maxLength={300} defaultValue={requisito?.mensaje ?? ""} className="admin-control h-auto w-full py-2" />
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="activo" defaultChecked={requisito?.activo ?? true} />
          Activo
        </label>
      </form>
    </Dialog>
  );
}
