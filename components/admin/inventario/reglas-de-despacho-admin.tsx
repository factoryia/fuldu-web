"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, X } from "lucide-react";

import { guardarReglasDeDespachoAction, simularDespachoAction } from "@/lib/actions/despacho";
import {
  ALCANCES,
  COBERTURA,
  MOTIVO_DE_FALTANTE,
  POLITICAS,
  cuerpoDeReglas,
  mover,
  type AlcanceDeRegla,
  type DispatchGroup,
  type DispatchLocation,
  type DispatchRule,
  type DispatchRules,
  type DispatchSimulation,
  type PoliticaDeAsignacion,
} from "@/lib/admin/reglas-de-despacho";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { SelectorDeProducto } from "@/components/admin/inventario/selector-de-producto";

const ETAPA: Record<DispatchRules["status"]["stage"], string> = {
  NO_AUTORIZADO: "No autorizada",
  AUTORIZADO: "Autorizada para configurar",
  CONFIGURADO: "Configurada",
};

function nuevoId(): string {
  return crypto.randomUUID();
}

/**
 * Tienda > Inventario > Reglas de despacho (motor de asignacion, Fase 1).
 *
 * Cuatro partes: la configuracion general, los grupos de ubicaciones, las reglas por destino y el simulador. Todo se
 * guarda de una vez con la version leida: si otra persona guardo antes, el backend responde 409 y la pantalla ofrece
 * recargar. El simulador no guarda nada ni reserva productos. Nada de esto lo ve el cliente.
 */
export function ReglasDeDespachoAdmin({
  businessId,
  inicial,
  puedeCambiar,
  puedeSimular,
}: {
  businessId: string;
  inicial: DispatchRules;
  puedeCambiar: boolean;
  puedeSimular: boolean;
}) {
  const router = useRouter();
  const [datos, setDatos] = useState(inicial);
  const [policy, setPolicy] = useState<PoliticaDeAsignacion>(inicial.settings.policy);
  const [multi, setMulti] = useState<boolean | null>(inicial.settings.multiLocation);
  const [split, setSplit] = useState<boolean | null>(inicial.settings.splitLines);
  const [grupos, setGrupos] = useState<DispatchGroup[]>(inicial.groups);
  const [reglas, setReglas] = useState<DispatchRule[]>(inicial.rules);
  const [error, setError] = useState<{ texto: string; conflicto: boolean } | null>(null);
  const [guardando, guardar] = useTransition();

  const ubicacionPorId = useMemo(() => new Map(datos.locations.map((u) => [u.id, u])), [datos.locations]);
  const agrupadas = useMemo(() => new Set(grupos.flatMap((g) => g.locations)), [grupos]);
  const libres = datos.locations.filter((u) => !agrupadas.has(u.id));
  const estado = datos.status;
  const soloLectura = !puedeCambiar;

  function onGuardar() {
    setError(null);
    guardar(async () => {
      const r = await guardarReglasDeDespachoAction(
        businessId,
        cuerpoDeReglas({
          version: datos.settings.version,
          policy,
          multiLocation: multi,
          splitLines: split,
          groups: grupos,
          rules: reglas,
        }),
      );
      if (!r.ok) {
        setError({ texto: r.message, conflicto: r.status === 409 && r.code === "dispatch_rules_changed" });
        return;
      }
      setDatos(r.valor);
      setGrupos(r.valor.groups);
      setReglas(r.valor.rules);
      setPolicy(r.valor.settings.policy);
      setMulti(r.valor.settings.multiLocation);
      setSplit(r.valor.settings.splitLines);
      toast("Configuracion guardada. Las ventas siguen usando el descuento de siempre.", "success");
    });
  }

  return (
    <div className="mt-4 space-y-4">
      <EstadoGeneral estado={estado} />

      {/* A. Configuracion general */}
      <section aria-labelledby="config-general" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="config-general" className="text-sm font-medium">
          Configuracion general
        </h2>
        <fieldset className="mt-3 space-y-2" disabled={soloLectura}>
          <legend className="text-xs text-muted-foreground">
            Cuando la ubicacion prioritaria para el destino no tiene todo el pedido
          </legend>
          {POLITICAS.map((p) => (
            <label key={p.id} className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name="politica"
                className="mt-1"
                checked={policy === p.id}
                onChange={() => setPolicy(p.id)}
              />
              <span>
                {p.label}
                {p.id === "CONSOLIDAR_PRIMERO" && <span className="text-xs text-muted-foreground"> (recomendada)</span>}
                <span className="block text-xs text-muted-foreground">{p.detalle}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SiNo
            nombre="multi"
            pregunta="Permitir abastecer un pedido desde varias ubicaciones"
            valor={multi}
            onCambio={(v) => {
              setMulti(v);
              if (v === false) setSplit(false);
            }}
            disabled={soloLectura}
          />
          <SiNo
            nombre="split"
            pregunta="Permitir repartir las unidades de un mismo producto entre ubicaciones"
            valor={multi === false ? false : split}
            onCambio={setSplit}
            disabled={soloLectura || multi === false}
            ayuda={multi === false ? "Sin varias ubicaciones no se pueden repartir las unidades." : undefined}
          />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Revision administrativa despues del pago: obligatoria cuando el motor este activo. No se puede desactivar.
        </p>
      </section>

      {/* B. Grupos */}
      <section aria-labelledby="grupos" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="grupos" className="text-sm font-medium">
            Grupos de ubicaciones
          </h2>
          {!soloLectura && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGrupos([...grupos, { id: nuevoId(), name: "", active: true, locations: [] }])}
            >
              <Plus aria-hidden /> Nuevo grupo
            </Button>
          )}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Cada ubicacion va en un solo grupo. La ciudad de una bodega no se deduce: la decides tu.
        </p>
        {grupos.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Todavia no hay grupos.</p>}
        <ul className="mt-3 space-y-3">
          {grupos.map((g, gi) => (
            <li key={g.id} className="rounded-lg border border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Nombre del grupo"
                  placeholder="Nombre del grupo (por ejemplo, Villavicencio)"
                  value={g.name}
                  maxLength={80}
                  disabled={soloLectura}
                  onChange={(e) => setGrupos(grupos.map((x) => (x.id === g.id ? { ...x, name: e.target.value } : x)))}
                  className="max-w-xs"
                />
                <label className="flex items-center gap-1 text-xs">
                  <input
                    type="checkbox"
                    checked={g.active}
                    disabled={soloLectura}
                    onChange={(e) =>
                      setGrupos(grupos.map((x) => (x.id === g.id ? { ...x, active: e.target.checked } : x)))
                    }
                  />
                  Activo
                </label>
                {!soloLectura && (
                  <>
                    <Button variant="ghost" size="sm" aria-label="Subir grupo" onClick={() => setGrupos(mover(grupos, gi, -1))}>
                      <ArrowUp aria-hidden />
                    </Button>
                    <Button variant="ghost" size="sm" aria-label="Bajar grupo" onClick={() => setGrupos(mover(grupos, gi, 1))}>
                      <ArrowDown aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Eliminar grupo"
                      onClick={() => {
                        setGrupos(grupos.filter((x) => x.id !== g.id));
                        setReglas(reglas.map((r) => ({ ...r, groups: r.groups.filter((id) => id !== g.id) })));
                      }}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </>
                )}
              </div>
              {!g.active && g.locations.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Grupo desactivado: sus ubicaciones no tienen prioridad en ninguna regla y solo se usan al final, como
                  respaldo. Para no usar una ubicacion, desactivala en Ubicaciones.
                </p>
              )}
              {g.locations.length === 0 && (
                <p className="mt-2 text-xs text-[var(--warning,#b45309)]">
                  Grupo vacio: se puede guardar, pero no sirve para despachar hasta que tenga ubicaciones.
                </p>
              )}
              <ol className="mt-2 space-y-1">
                {g.locations.map((id, li) => {
                  const u = ubicacionPorId.get(id);
                  return (
                    <li key={id} className="flex items-center gap-2 text-sm">
                      <span className="w-5 text-right text-xs tabular-nums text-muted-foreground">{li + 1}.</span>
                      <span className="min-w-0 flex-1 truncate">{u?.nombre ?? "Ubicacion desconocida"}</span>
                      <EstadoDeUbicacion u={u} />
                      {!soloLectura && (
                        <span className="flex">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Subir ubicacion"
                            onClick={() => setGrupos(grupos.map((x) => (x.id === g.id ? { ...x, locations: mover(x.locations, li, -1) } : x)))}
                          >
                            <ArrowUp aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Bajar ubicacion"
                            onClick={() => setGrupos(grupos.map((x) => (x.id === g.id ? { ...x, locations: mover(x.locations, li, 1) } : x)))}
                          >
                            <ArrowDown aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Quitar ubicacion del grupo"
                            onClick={() =>
                              setGrupos(grupos.map((x) => (x.id === g.id ? { ...x, locations: x.locations.filter((l) => l !== id) } : x)))
                            }
                          >
                            <X aria-hidden />
                          </Button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              {!soloLectura && libres.length > 0 && (
                <SelectNative
                  aria-label={`Agregar ubicacion a ${g.name || "este grupo"}`}
                  className="mt-2 max-w-sm"
                  value=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (!id) return;
                    setGrupos(grupos.map((x) => (x.id === g.id ? { ...x, locations: [...x.locations, id] } : x)));
                  }}
                >
                  <option value="">Agregar una ubicacion…</option>
                  {libres.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nombre}
                      {u.elegible ? "" : " (no disponible para vender en linea)"}
                    </option>
                  ))}
                </SelectNative>
              )}
            </li>
          ))}
        </ul>
        {libres.some((u) => u.elegible) && (
          <p className="mt-3 text-xs text-muted-foreground">
            Sin grupo (se usan al final, como respaldo): {libres.filter((u) => u.elegible).map((u) => u.nombre).join(", ")}.
          </p>
        )}
      </section>

      {/* C. Reglas */}
      <section aria-labelledby="reglas" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="reglas" className="text-sm font-medium">
            Reglas segun el destino
          </h2>
          {!soloLectura && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setReglas([
                  ...reglas,
                  {
                    id: nuevoId(),
                    scope: reglas.some((r) => r.scope === "PREDETERMINADA") ? "MUNICIPIO_Y_DEPARTAMENTO" : "PREDETERMINADA",
                    municipality: "",
                    department: "",
                    destinationKey: "",
                    label: "",
                    active: true,
                    groups: [],
                  },
                ])
              }
            >
              <Plus aria-hidden /> Nueva regla
            </Button>
          )}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Se aplica la mas especifica: municipio y departamento, municipio, departamento y, si no, la de los demas
          destinos. Una regla ordena las ubicaciones; no prohibe usar otras como respaldo.
        </p>
        <datalist id="destinos-configurados">
          {datos.destinations.map((d) => (
            <option key={d.llave} value={d.municipio ?? ""}>
              {d.etiqueta}
            </option>
          ))}
        </datalist>
        {reglas.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Todavia no hay reglas.</p>}
        <ul className="mt-3 space-y-3">
          {reglas.map((r) => {
            const alcance = ALCANCES.find((a) => a.id === r.scope)!;
            const cambiar = (c: Partial<DispatchRule>) => setReglas(reglas.map((x) => (x.id === r.id ? { ...x, ...c } : x)));
            const disponibles = grupos.filter((g) => !r.groups.includes(g.id));
            return (
              <li key={r.id} className="rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <SelectNative
                    aria-label="A que destinos aplica"
                    className="max-w-xs"
                    value={r.scope}
                    disabled={soloLectura}
                    onChange={(e) => cambiar({ scope: e.target.value as AlcanceDeRegla, label: "" })}
                  >
                    {ALCANCES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </SelectNative>
                  {alcance.pideMunicipio && (
                    <Input
                      aria-label="Municipio"
                      placeholder="Municipio"
                      list="destinos-configurados"
                      value={r.municipality}
                      disabled={soloLectura}
                      onChange={(e) => cambiar({ municipality: e.target.value, label: "" })}
                      className="max-w-[12rem]"
                    />
                  )}
                  {alcance.pideDepartamento && (
                    <Input
                      aria-label="Departamento"
                      placeholder="Departamento"
                      value={r.department}
                      disabled={soloLectura}
                      onChange={(e) => cambiar({ department: e.target.value, label: "" })}
                      className="max-w-[12rem]"
                    />
                  )}
                  <label className="flex items-center gap-1 text-xs">
                    <input
                      type="checkbox"
                      checked={r.active}
                      disabled={soloLectura}
                      onChange={(e) => cambiar({ active: e.target.checked })}
                    />
                    Activa
                  </label>
                  {!soloLectura && (
                    <Button variant="ghost" size="sm" aria-label="Eliminar regla" onClick={() => setReglas(reglas.filter((x) => x.id !== r.id))}>
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </div>
                <ol className="mt-2 space-y-1">
                  {r.groups.map((gid, i) => {
                    const g = grupos.find((x) => x.id === gid);
                    return (
                      <li key={gid} className="flex items-center gap-2 text-sm">
                        <span className="w-5 text-right text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
                        <span className="min-w-0 flex-1 truncate">{g?.name || "Grupo sin nombre"}</span>
                        {g && !g.active && <Badge variant="warning">Inactivo</Badge>}
                        {!soloLectura && (
                          <span className="flex">
                            <Button variant="ghost" size="sm" aria-label="Subir grupo en la regla" onClick={() => cambiar({ groups: mover(r.groups, i, -1) })}>
                              <ArrowUp aria-hidden />
                            </Button>
                            <Button variant="ghost" size="sm" aria-label="Bajar grupo en la regla" onClick={() => cambiar({ groups: mover(r.groups, i, 1) })}>
                              <ArrowDown aria-hidden />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Quitar grupo de la regla"
                              onClick={() => cambiar({ groups: r.groups.filter((x) => x !== gid) })}
                            >
                              <X aria-hidden />
                            </Button>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
                {r.groups.length === 0 && (
                  <p className="mt-2 text-xs text-[var(--warning,#b45309)]">Esta regla no tiene ubicaciones disponibles.</p>
                )}
                {(r.fallback?.length ?? 0) > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Respaldo, al final y en el orden global (segun lo guardado): {r.fallback!.join(", ")}.
                  </p>
                )}
                {!soloLectura && disponibles.length > 0 && (
                  <SelectNative
                    aria-label="Agregar grupo a la regla"
                    className="mt-2 max-w-sm"
                    value=""
                    onChange={(e) => e.target.value && cambiar({ groups: [...r.groups, e.target.value] })}
                  >
                    <option value="">Agregar un grupo…</option>
                    {disponibles.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name || "Grupo sin nombre"}
                      </option>
                    ))}
                  </SelectNative>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {puedeCambiar && (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={onGuardar} disabled={guardando}>
            {guardando && <Loader2 className="animate-spin" aria-hidden />} Guardar configuracion
          </Button>
          <span className="text-xs text-muted-foreground">
            Guardar no activa nada: la funcionalidad todavia no esta activa para pedidos reales.
          </span>
        </div>
      )}
      {error && (
        <Alert variant="error" title={error.conflicto ? "Otra persona guardo antes" : "No se guardo la configuracion"}>
          {error.texto}
          {error.conflicto && (
            <div className="mt-2">
              <Button variant="outline" size="sm" onClick={() => router.refresh()}>
                Actualizar la pantalla
              </Button>
            </div>
          )}
        </Alert>
      )}

      {/* D. Simulador */}
      {puedeSimular && (
        <Simulador businessId={businessId} destinos={datos.destinations} compatible={estado.inventoryCompatible} />
      )}
    </div>
  );
}

function EstadoGeneral({ estado }: { estado: DispatchRules["status"] }) {
  return (
    <section aria-labelledby="estado-despacho" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 id="estado-despacho" className="flex flex-wrap items-center gap-2 text-sm font-medium">
        Estado
        <Badge variant={estado.stage === "CONFIGURADO" ? "success" : "neutral"}>{ETAPA[estado.stage]}</Badge>
        <Badge variant={estado.operational === "ACTIVO" ? "success" : "neutral"}>
          {estado.operational === "ACTIVO" ? "Operativo: encendido" : "Operativo: apagado"}
        </Badge>
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {estado.operational === "ACTIVO"
          ? "El motor asigna los pedidos reales por destino: el equipo acepta o cambia cada asignacion en Pedidos."
          : "La funcionalidad esta autorizada para configuracion y simulacion, pero todavia no esta activa para pedidos reales. Las ventas siguen descontando como siempre."}
      </p>
      {estado.pending.length > 0 && (
        <Alert variant="info" title="Para completar la configuracion" className="mt-3">
          <ul className="list-disc space-y-0.5 pl-4">
            {estado.pending.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Alert>
      )}
      {estado.warnings.length > 0 && (
        <Alert variant="warning" title="Revisa" className="mt-3">
          <ul className="list-disc space-y-0.5 pl-4">
            {estado.warnings.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Alert>
      )}
    </section>
  );
}

function EstadoDeUbicacion({ u }: { u: DispatchLocation | undefined }) {
  if (!u) return <Badge variant="danger">No existe</Badge>;
  if (!u.activa) return <Badge variant="warning">Desactivada</Badge>;
  if (!u.enLinea) return <Badge variant="warning">No vende en linea</Badge>;
  return u.principal ? <Badge variant="neutral">Principal</Badge> : null;
}

function SiNo({
  nombre,
  pregunta,
  valor,
  onCambio,
  disabled,
  ayuda,
}: {
  nombre: string;
  pregunta: string;
  valor: boolean | null;
  onCambio: (v: boolean) => void;
  disabled?: boolean;
  ayuda?: string;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm">{pregunta}</legend>
      <div className="mt-1 flex gap-4 text-sm">
        <label className="flex items-center gap-1">
          <input type="radio" name={nombre} checked={valor === true} onChange={() => onCambio(true)} /> Si
        </label>
        <label className="flex items-center gap-1">
          <input type="radio" name={nombre} checked={valor === false} onChange={() => onCambio(false)} /> No
        </label>
      </div>
      {valor === null && <p className="mt-1 text-xs text-[var(--warning,#b45309)]">Sin decidir.</p>}
      {ayuda && <p className="mt-1 text-xs text-muted-foreground">{ayuda}</p>}
    </fieldset>
  );
}

function Simulador({
  businessId,
  destinos,
  compatible,
}: {
  businessId: string;
  destinos: DispatchRules["destinations"];
  compatible: boolean;
}) {
  const [destino, setDestino] = useState<string>(destinos[0]?.llave ?? "");
  const [municipio, setMunicipio] = useState("");
  const [departamento, setDepartamento] = useState("");
  const [lineas, setLineas] = useState<{ id: string; titulo: string; cantidad: number }[]>([]);
  const [resultado, setResultado] = useState<DispatchSimulation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [simulando, simular] = useTransition();

  function onSimular() {
    setError(null);
    simular(async () => {
      const cuerpo =
        destino === "__otro"
          ? { municipality: municipio, department: departamento }
          : destino === "__sin"
            ? {}
            : { destinationKey: destino };
      const r = await simularDespachoAction(businessId, {
        ...cuerpo,
        lines: lineas.map((l) => ({ productId: l.id, quantity: l.cantidad })),
      });
      if (!r.ok) {
        setResultado(null);
        setError(r.message);
        return;
      }
      setResultado(r.valor);
    });
  }

  return (
    <section aria-labelledby="simulador" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 id="simulador" className="text-sm font-medium">
        Simular asignacion
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Usa la configuracion guardada y las existencias de este momento. No crea pedidos, no reserva productos y no
        mueve inventario.
      </p>
      {!compatible && (
        <Alert variant="warning" className="mt-3">
          El inventario de este negocio no se lleva por ubicaciones como fuente: no se puede simular.
        </Alert>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <SelectNative aria-label="Destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
          {destinos.map((d) => (
            <option key={d.llave} value={d.llave}>
              {d.etiqueta}
            </option>
          ))}
          <option value="__otro">Otro destino…</option>
          <option value="__sin">Sin destino confirmado</option>
        </SelectNative>
        {destino === "__otro" && (
          <div className="flex gap-2">
            <Input aria-label="Municipio del destino" placeholder="Municipio" value={municipio} onChange={(e) => setMunicipio(e.target.value)} />
            <Input aria-label="Departamento del destino" placeholder="Departamento" value={departamento} onChange={(e) => setDepartamento(e.target.value)} />
          </div>
        )}
      </div>
      <div className="mt-3">
        <SelectorDeProducto
          businessId={businessId}
          etiqueta="Agregar producto a la simulacion"
          excluir={lineas.map((l) => l.id)}
          onElegir={(p) => setLineas([...lineas, { id: p.id, titulo: p.title, cantidad: 1 }])}
        />
      </div>
      {lineas.length > 0 && (
        <ul className="mt-3 space-y-1">
          {lineas.map((l) => (
            <li key={l.id} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{l.titulo}</span>
              <Input
                aria-label={`Cantidad de ${l.titulo}`}
                type="number"
                min={1}
                max={100000}
                value={l.cantidad}
                onChange={(e) =>
                  setLineas(lineas.map((x) => (x.id === l.id ? { ...x, cantidad: Math.max(1, Number(e.target.value) || 1) } : x)))
                }
                className="w-24"
              />
              <Button variant="ghost" size="sm" aria-label={`Quitar ${l.titulo}`} onClick={() => setLineas(lineas.filter((x) => x.id !== l.id))}>
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        <Button onClick={onSimular} disabled={simulando || lineas.length === 0 || !compatible}>
          {simulando && <Loader2 className="animate-spin" aria-hidden />} Simular
        </Button>
      </div>
      {error && (
        <Alert variant="error" title="No se pudo simular" className="mt-3">
          {error}
        </Alert>
      )}
      {resultado && <ResultadoDeSimulacion r={resultado} />}
    </section>
  );
}

/** El resultado de una simulacion: cobertura, viabilidad, tomas por ubicacion y faltantes. */
export function ResultadoDeSimulacion({ r }: { r: DispatchSimulation }) {
  return (
    <div className="mt-4 space-y-3" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant={r.coverage === "COMPLETA" ? "success" : r.coverage === "NO_VERIFICABLE" ? "neutral" : "warning"}>
          {COBERTURA[r.coverage]}
        </Badge>
        <Badge variant={r.viable ? "success" : "warning"}>
          {r.viable ? "Pedido completo abastecible" : "Pedido completo no abastecible"}
        </Badge>
        <span className="text-muted-foreground">
          {r.locationsUsed.length} {r.locationsUsed.length === 1 ? "ubicacion" : "ubicaciones"} · Regla: {r.rule} ·{" "}
          {POLITICAS.find((p) => p.id === r.policy)?.label}
        </span>
      </div>
      <p className="text-sm">{r.reason}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-1 pr-3 font-medium">Producto</th>
              <th className="py-1 pr-3 text-right font-medium">Solicitado</th>
              <th className="py-1 pr-3 font-medium">Ubicacion propuesta</th>
              <th className="py-1 pr-3 text-right font-medium">Asignado</th>
              <th className="py-1 pr-3 text-right font-medium">Faltante</th>
            </tr>
          </thead>
          <tbody>
            {r.lines.map((l) => (
              <tr key={l.productId} className="border-b border-border align-top">
                <td className="py-1.5 pr-3">
                  {l.title ?? l.productId}
                  {l.reason && <span className="block text-xs text-[var(--warning,#b45309)]">{MOTIVO_DE_FALTANTE[l.reason]}</span>}
                </td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{l.requested}</td>
                <td className="py-1.5 pr-3">
                  {l.takes.length === 0
                    ? "—"
                    : l.takes.map((t) => (
                        <span key={t.locationId} className="block">
                          {t.locationName}: {t.quantity}{" "}
                          <span className="text-xs text-muted-foreground">(hay {t.available})</span>
                        </span>
                      ))}
                </td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{l.assigned}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{l.missing + l.unverified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {r.warnings.length > 0 && (
        <Alert variant="warning">
          <ul className="list-disc space-y-0.5 pl-4">
            {r.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}
      <p className="text-xs text-muted-foreground">{r.notice}</p>
    </div>
  );
}
