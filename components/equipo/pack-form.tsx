"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  Bot,
  Boxes,
  Briefcase,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardList,
  CornerUpRight,
  FileText,
  Globe,
  Images,
  Info,
  Layers,
  type LucideIcon,
  MapPin,
  Megaphone,
  MessageCircle,
  Search,
  SearchX,
  Settings2,
  ShoppingBag,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";

import { savePackAction } from "@/lib/actions/team";
import {
  OPERACION_LABEL,
  arbolDelPaquete,
  nombresDe,
  permisosVigentes,
  type AreaDelPaquete,
  type SeccionDelPaquete,
} from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { PackPermissions, PermissionPack } from "@/types";

const COLUMNAS = ["GET", "POST", "PUT", "DELETE"] as const;

/** El icono de cada area: los mismos del menu. Un area nueva sin icono sale con Layers. */
const ICONO_DEL_AREA: Record<string, LucideIcon> = {
  CHATS: MessageCircle,
  SEGUIMIENTO: CornerUpRight,
  ANALITICA: BarChart3,
  AGENDA: CalendarDays,
  RESERVAS: CalendarCheck,
  EVENTOS: Ticket,
  PQRS: ClipboardList,
  VACANTES: Briefcase,
  SEDES: MapPin,
  CAMPANAS: Megaphone,
  ABASTECIMIENTO: Boxes,
  TIENDA: ShoppingBag,
  SITIOS: Globe,
  PUBLICACIONES: Images,
  PLANTILLAS: FileText,
  AGENTES: Bot,
  CONOCIMIENTO: BookOpen,
  EQUIPO: Users,
  ASISTENTE: Sparkles,
  AJUSTES: Settings2,
};

type Estado = "todos" | "algunos" | "ninguno";

/** Una casilla que tambien sabe estar a medias (seleccionar todo de un grupo). */
function Casilla({
  estado,
  onChange,
  disabled,
  label,
  className,
}: {
  estado: Estado;
  onChange: () => void;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  return (
    <Checkbox
      aria-label={label}
      aria-checked={estado === "algunos" ? "mixed" : estado === "todos"}
      checked={estado === "todos"}
      indeterminate={estado === "algunos"}
      onChange={onChange}
      disabled={disabled}
      className={className}
    />
  );
}

/**
 * Un permiso suelto como pastilla: la casilla y su nombre, y toda la pastilla
 * se puede pulsar (es el `label` de la casilla). Marcada se tine del color de
 * la marca; apagada (sin poder cambiarla) se ve tenue.
 */
function Opcion({
  marcado,
  onChange,
  disabled,
  label,
  children,
  ajustada = false,
}: {
  marcado: boolean;
  onChange: () => void;
  disabled: boolean;
  label: string;
  children: ReactNode;
  /** En la rejilla de las cuatro: ancho fijo y el texto se corta. */
  ajustada?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex min-h-7 min-w-0 select-none items-center gap-1.5 rounded-md border px-2 py-1 text-xs leading-tight transition-colors duration-150",
        marcado
          ? "border-primary/35 bg-primary/10 text-foreground"
          : "border-border bg-card text-muted-foreground",
        disabled
          ? "cursor-not-allowed"
          : cn("cursor-pointer hover:text-foreground", marcado ? "hover:border-primary/60" : "hover:border-foreground/20"),
        disabled && !marcado && "text-subtle",
      )}
    >
      <Checkbox size="sm" aria-label={label} checked={marcado} onChange={onChange} disabled={disabled} />
      <span className={ajustada ? "truncate" : undefined}>{children}</span>
    </label>
  );
}

/** Una nota corta del formulario, con su icono. */
function Nota({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
      <Info className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/**
 * El paquete como arbol: cada area del menu, sus secciones, y por seccion las
 * cuatro operaciones (consultar, crear, modificar, eliminar) mas sus especiales
 * (permisos v2). Lo que se ofrece sale entero del backend (`GET /packs/permissions`):
 * solo las secciones de los modulos que el negocio tiene encendidos.
 *
 * Marcar el area o la seccion marca solo lo suyo; nunca toca otra. Lo que el
 * paquete tenia de un modulo apagado no se pinta pero se conserva al guardar.
 */
export function PackForm({
  businessId,
  pack,
  onClose,
  disponibles = null,
  soloLectura = false,
  limite = null,
}: {
  businessId: string;
  pack: PermissionPack | null;
  onClose: () => void;
  /** Lo que un paquete puede dar en este negocio. Null = no se pudo leer. */
  disponibles?: PackPermissions | null;
  /** Sin PUT_PAQUETES: se ve el paquete pero no se cambia. */
  soloLectura?: boolean;
  /**
   * Los permisos de quien edita, si es un asesor: no puede dar otros (lo
   * rechaza el backend igual). Quitar si puede. null = el dueno: sin limite.
   */
  limite?: readonly string[] | null;
}) {
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(pack?.name ?? "");
  // Con todos los del paquete, tambien los de modulos apagados que no se
  // pintan: guardar los conserva en vez de borrarlos sin que nadie lo vea.
  const [selected, setSelected] = useState<Set<string>>(() => new Set(pack?.permissions ?? []));
  const original = useMemo(() => new Set(pack?.permissions ?? []), [pack]);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState("");
  const arbol = useMemo(() => arbolDelPaquete(disponibles), [disponibles]);
  const [abiertas, setAbiertas] = useState<Set<string>>(() => new Set());
  const builtin = pack?.builtin ?? false;
  const dormidos = selected.size - permisosVigentes([...selected], disponibles).length;
  const bloqueado = pending || soloLectura;
  // Solo para el resumen del pie: cuantos de los que se ofrecen estan marcados.
  const ofrecidos = useMemo(() => arbol.flatMap(nombresDe), [arbol]);
  const marcadosEnTotal = ofrecidos.filter((n) => selected.has(n)).length;

  /** Si esta casilla se puede cambiar: quitar siempre; agregar, solo lo que quien edita tiene. */
  const puedeCambiar = (p: string) => !bloqueado && (!limite || limite.includes(p) || original.has(p));

  const q = filtro.trim().toLowerCase();
  const visibles: AreaDelPaquete[] = q
    ? arbol
        .map((a) => ({
          ...a,
          sections: a.label.toLowerCase().includes(q)
            ? a.sections
            : a.sections.filter((s) => s.label.toLowerCase().includes(q)),
        }))
        .filter((a) => a.sections.length > 0)
    : arbol;

  function estadoDe(nombres: string[]): Estado {
    const marcados = nombres.filter((n) => selected.has(n)).length;
    if (marcados === 0) return "ninguno";
    return marcados === nombres.length ? "todos" : "algunos";
  }

  function alternar(permission: string) {
    if (!puedeCambiar(permission)) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  }

  /** Todo de un grupo: si estaba todo marcado lo quita; si no, marca lo que se pueda. */
  function alternarGrupo(nombres: string[]) {
    const cambiables = nombres.filter(puedeCambiar);
    const todos = cambiables.length > 0 && cambiables.every((n) => selected.has(n));
    setSelected((prev) => {
      const next = new Set(prev);
      for (const n of cambiables) {
        if (todos) next.delete(n);
        else next.add(n);
      }
      return next;
    });
  }

  function abrir(area: string) {
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(area)) next.delete(area);
      else next.add(area);
      return next;
    });
  }

  function guardar() {
    setError(null);
    startTransition(async () => {
      const result = await savePackAction(businessId, pack?.id ?? null, name, [...selected]);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onClose();
    });
  }

  /*
    Una seccion: su casilla de "todo" con el nombre, y las cuatro de siempre
    como pastillas en columnas fijas (la que no existe deja su hueco, asi
    Consultar queda siempre bajo Consultar). Las especiales, debajo.
  */
  function fila(s: SeccionDelPaquete) {
    const nombres = nombresDe(s);
    return (
      <li key={s.section} className="rounded-lg px-2.5 py-2 transition-colors hover:bg-accent/60">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
          <label className="flex min-w-0 flex-1 items-center gap-2.5 text-sm">
            <Casilla
              estado={estadoDe(nombres)}
              onChange={() => alternarGrupo(nombres)}
              disabled={bloqueado || !nombres.some(puedeCambiar)}
              label={`Todo en ${s.label}`}
            />
            <span className="truncate" title={s.label}>
              {s.label}
            </span>
          </label>
          <div className="grid grid-cols-2 gap-1.5 pl-6.5 sm:grid-cols-4 md:w-[26rem] md:shrink-0 md:pl-0">
            {COLUMNAS.map((op) => {
              const p = s.crud.find((c) => c.operation === op);
              return p ? (
                <Opcion
                  key={op}
                  ajustada
                  label={`${s.label}: ${OPERACION_LABEL[op].toLowerCase()}`}
                  marcado={selected.has(p.name)}
                  onChange={() => alternar(p.name)}
                  disabled={!puedeCambiar(p.name)}
                >
                  {OPERACION_LABEL[op]}
                </Opcion>
              ) : (
                <span
                  key={op}
                  className="flex min-h-7 items-center justify-center rounded-md border border-dashed border-border text-xs text-subtle"
                  aria-hidden
                >
                  —
                </span>
              );
            })}
          </div>
        </div>
        {s.especiales.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5 pl-6.5">
            {s.especiales.map((e) => (
              <li key={e.name} className="min-w-0 max-w-full">
                <Opcion
                  label={`${s.label}: ${e.label}`}
                  marcado={selected.has(e.name)}
                  onChange={() => alternar(e.name)}
                  disabled={!puedeCambiar(e.name)}
                >
                  {e.label}
                </Opcion>
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  }

  const pie = (
    <div className="space-y-3">
      {error && <Alert variant="error">{error}</Alert>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden text-xs text-muted-foreground sm:block">
          {disponibles && (
            <>
              <span className="font-medium tabular-nums text-foreground">{marcadosEnTotal}</span> de{" "}
              <span className="tabular-nums">{ofrecidos.length}</span> permisos marcados
            </>
          )}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            {soloLectura ? "Cerrar" : "Cancelar"}
          </Button>
          {!soloLectura && (
            <Button type="button" onClick={guardar} loading={pending}>
              Guardar
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <Dialog
      title={pack ? (soloLectura ? pack.name : `Editar ${pack.name}`) : "Nuevo paquete"}
      description="Marca, seccion por seccion, que puede consultar, crear, modificar y eliminar quien reciba este paquete. Cada casilla vale sola: consultar no da crear."
      onClose={onClose}
      size="lg"
      className="w-[min(94vw,48rem)]"
      footer={pie}
    >
      <div className="space-y-4">
        <Field
          label="Nombre"
          htmlFor="pack-name"
          hint={builtin ? "Los paquetes de fabrica no se renombran." : undefined}
        >
          <Input
            id="pack-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            disabled={builtin || bloqueado}
            required
          />
        </Field>

        {limite && !soloLectura && (
          <Nota>Solo puedes dar permisos que tu tambien tienes; los demas salen apagados.</Nota>
        )}

        {!disponibles ? (
          <Alert variant="error">
            No se pudieron leer los permisos de este negocio. El paquete se guarda con los que ya tiene.
          </Alert>
        ) : (
          // -mt-3 compensa el py-3 de la barra: el hueco con el nombre queda igual que el resto.
          <div className="-mt-3">
            {/* Pegada arriba al desplazar: buscar y expandir siempre a mano. El sticky
                se mide desde dentro del py-5 del cuerpo: -top-5 la sube hasta el borde. */}
            <div className="sticky -top-5 z-10 -mx-6 flex items-center gap-2 bg-card px-6 py-3">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  aria-label="Buscar una seccion"
                  placeholder="Buscar: pedidos, envios, plantillas..."
                  value={filtro}
                  onChange={(e) => setFiltro(e.target.value)}
                  className="h-9 pl-9 hover:border-foreground/20 focus-visible:border-primary/50"
                />
              </div>
              <div className="flex shrink-0 items-center rounded-lg border border-border bg-background p-0.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => setAbiertas(new Set(arbol.map((a) => a.area)))}
                  title="Expandir todo"
                  className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  <ChevronsUpDown className="size-3.5" aria-hidden />
                  <span className="sr-only sm:not-sr-only">Expandir todo</span>
                </button>
                <span className="mx-0.5 h-4 w-px bg-border" aria-hidden />
                <button
                  type="button"
                  onClick={() => setAbiertas(new Set())}
                  title="Contraer todo"
                  className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  <ChevronsDownUp className="size-3.5" aria-hidden />
                  <span className="sr-only sm:not-sr-only">Contraer todo</span>
                </button>
              </div>
            </div>

            <ul className="space-y-2">
              {visibles.map((a) => {
                const nombres = nombresDe(a);
                const marcados = nombres.filter((n) => selected.has(n)).length;
                const abierta = q !== "" || abiertas.has(a.area);
                const Icono = ICONO_DEL_AREA[a.area] ?? Layers;
                const avance = nombres.length > 0 ? (marcados / nombres.length) * 100 : 0;
                const contenido = `pack-area-${a.area}`;
                return (
                  <li
                    key={a.area}
                    className={cn(
                      "overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-200",
                      abierta ? "border-foreground/15 shadow-sm" : "border-border",
                    )}
                  >
                    <div className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent/50">
                      <Casilla
                        estado={estadoDe(nombres)}
                        onChange={() => alternarGrupo(nombres)}
                        disabled={bloqueado || !nombres.some(puedeCambiar)}
                        label={`Todo el modulo ${a.label}`}
                      />
                      <button
                        type="button"
                        onClick={() => abrir(a.area)}
                        aria-expanded={abierta}
                        aria-controls={contenido}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                      >
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200",
                            marcados > 0
                              ? "bg-primary/12 text-primary"
                              : "bg-muted text-muted-foreground group-hover:text-foreground",
                          )}
                        >
                          <Icono className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{a.label}</span>
                          <span
                            className="mt-1.5 block h-1 w-full max-w-36 overflow-hidden rounded-full bg-foreground/10"
                            aria-hidden
                          >
                            <span
                              className="block h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                              style={{ width: `${avance}%` }}
                            />
                          </span>
                        </span>
                        <span
                          className={cn(
                            "shrink-0 text-xs tabular-nums",
                            marcados > 0 ? "font-medium text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {marcados} de {nombres.length}
                        </span>
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors group-hover:text-foreground">
                          <ChevronDown
                            className={cn(
                              "size-4 transition-transform duration-200 ease-out",
                              abierta && "rotate-180",
                            )}
                            aria-hidden
                          />
                        </span>
                      </button>
                    </div>
                    {/* Se abre y se cierra deslizando: la fila de la rejilla va de 0fr a 1fr.
                        Cerrada queda inerte para que el tabulador no entre. */}
                    <div
                      id={contenido}
                      inert={!abierta}
                      className={cn(
                        "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
                        abierta ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                      )}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <ul className="space-y-0.5 border-t border-border bg-muted/50 p-1.5">
                          {a.sections.map(fila)}
                        </ul>
                      </div>
                    </div>
                  </li>
                );
              })}
              {visibles.length === 0 && (
                <li className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  <SearchX className="size-5 text-subtle" aria-hidden />
                  Ninguna seccion se llama asi.
                </li>
              )}
            </ul>
          </div>
        )}

        {dormidos > 0 && (
          <Nota>
            Ademas tiene {dormidos} {dormidos === 1 ? "permiso" : "permisos"} de modulos que
            este negocio no tiene encendidos: se conservan y vuelven a valer si se encienden.
          </Nota>
        )}
      </div>
    </Dialog>
  );
}
