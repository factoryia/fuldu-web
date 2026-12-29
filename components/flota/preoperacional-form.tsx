"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Camera, Check, Minus, X } from "lucide-react";

import type { ResultadoDeFlota } from "@/lib/actions/flota";
import { ESTADO_PUNTO, NIVEL_COMBUSTIBLE, RESULTADO, type Asignable } from "@/lib/flota";
import { fotoLigera } from "@/lib/foto-ligera";
import { cn } from "@/lib/utils";
import { Firma } from "@/components/flota/firma";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { EstadoDePunto, FormatoPreoperacional, NivelDeCombustible, ResultadoDePreoperacional } from "@/types";

type Punto = FormatoPreoperacional["partes"][number]["puntos"][number];
interface Marca {
  estado?: EstadoDePunto;
  nota?: string;
  vence?: string;
  foto?: { blob: Blob; url: string };
}

const BOTONES = [
  { estado: "BUENO", Icono: Check, activo: "border-transparent bg-[var(--success)] text-white" },
  { estado: "MALO", Icono: X, activo: "border-transparent bg-destructive text-white" },
  { estado: "NO_APLICA", Icono: Minus, activo: "border-transparent bg-muted-foreground text-white" },
] as const;

/** Lo que le falta a un punto; null si ya esta. Son las mismas reglas del backend, dichas antes de enviar. */
export function queFalta(punto: Punto, m: Marca | undefined, fecha: string): string | null {
  if (!m?.estado) return "Sin revisar";
  if (m.estado === "MALO" && !m.foto) return "Falta la foto";
  if (punto.pideFecha && m.estado === "BUENO") {
    if (!m.vence) return "Falta la fecha de vencimiento";
    if (m.vence < fecha) return "Está vencido: márcalo como malo y toma la foto";
  }
  return null;
}

/**
 * En el panel se elige el vehiculo y el conductor; desde un servicio ya vienen, y la fecha es hoy; con un enlace el
 * vehiculo ya viene y quien inspecciona se escribe.
 */
export type QuienInspecciona =
  | {
      en: "panel";
      vehiculos: readonly Asignable[];
      conductores: readonly Asignable[];
      vehiculoId: string;
      /** El conductor que maneja cada vehiculo, para proponerlo. */
      conductorDe: Readonly<Record<string, string>>;
    }
  | { en: "servicio"; vehiculo: string; conductor: string }
  | { en: "enlace"; nombre: string };

/** El preoperacional por pasos: los datos, cada parte del vehiculo y la firma. */
export function PreoperacionalForm({
  formato,
  quien,
  hoy,
  enviar,
}: {
  formato: FormatoPreoperacional;
  quien: QuienInspecciona;
  hoy: string;
  enviar: (datos: FormData) => Promise<ResultadoDeFlota<unknown>>;
}) {
  const [paso, setPaso] = useState(0);
  const [datos, setDatos] = useState({
    vehiculoId: quien.en === "panel" ? quien.vehiculoId : "",
    conductorId: quien.en === "panel" ? (quien.conductorDe[quien.vehiculoId] ?? "") : "",
    nombre: quien.en === "enlace" ? quien.nombre : "",
    documento: "",
    fecha: hoy,
    kilometraje: "",
    combustible: "" as NivelDeCombustible | "",
    observaciones: "",
    resultado: "" as ResultadoDePreoperacional | "",
  });
  const [marcas, setMarcas] = useState<Record<string, Marca>>({});
  const [firma, setFirma] = useState<Blob | null>(null);
  const [revisado, setRevisado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, startTransition] = useTransition();
  const titulo = useRef<HTMLHeadingElement>(null);
  const enviado = useRef(false);

  const cambiar = (d: Partial<typeof datos>) => setDatos((x) => ({ ...x, ...d }));
  const marcar = (clave: string, m: Marca) => setMarcas((x) => ({ ...x, [clave]: { ...x[clave], ...m } }));

  const ultimo = formato.partes.length + 1;
  const parte = formato.partes[paso - 1];
  const nombres = ["Datos básicos", ...formato.partes.map((p) => p.nombre), "Firma"];
  const malos = formato.partes.flatMap((p) => p.puntos).filter((p) => marcas[p.clave]?.estado === "MALO");
  const empezado = Object.keys(marcas).length > 0;

  // Cerrar la pestana a mitad de camino perderia las fotos.
  useEffect(() => {
    if (!empezado) return;
    const avisar = (e: BeforeUnloadEvent) => {
      if (!enviado.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [empezado]);

  function faltaEn(n: number): string | null {
    if (n === 0) {
      if (quien.en === "panel" && !datos.vehiculoId) return "Elige el vehículo.";
      if (quien.en === "panel" && !datos.conductorId) return "Elige el conductor.";
      if (quien.en === "enlace" && !(datos.nombre.trim() && datos.documento.trim())) return "Escribe tu nombre y tu documento.";
      if (!datos.fecha || datos.fecha > hoy) return "La fecha no puede ser futura.";
      return datos.combustible ? null : "Elige el nivel de combustible.";
    }
    if (n < ultimo) {
      const faltan = formato.partes[n - 1].puntos.filter((p) => queFalta(p, marcas[p.clave], datos.fecha)).length;
      return faltan === 0 ? null : faltan === 1 ? "Queda un punto por completar." : `Quedan ${faltan} puntos por completar.`;
    }
    if (quien.en !== "enlace" && !datos.resultado) return "Elige el resultado.";
    if (malos.length > 0 && datos.resultado === "APTO") return "Con puntos malos no puede quedar apto sin observaciones.";
    return firma ? null : "Falta la firma.";
  }

  function ir(n: number) {
    setPaso(n);
    setRevisado(false);
    setError(null);
    // Se firma lo que se ve: al salir de la firma para cambiar algo, se vuelve a firmar.
    setFirma(null);
    // El foco al titulo: sin esto, en el celular el paso nuevo empieza por el final.
    requestAnimationFrame(() => {
      titulo.current?.focus({ preventScroll: true });
      titulo.current?.scrollIntoView?.({ block: "start" });
    });
  }

  function seguir() {
    const falta = faltaEn(paso);
    if (falta) {
      setRevisado(true);
      setError(falta);
      return;
    }
    if (paso < ultimo) return ir(paso + 1);
    // Cambiar la fecha al volver atras puede dejar vencido un extintor que estaba bien.
    for (let n = 0; n < ultimo; n++) {
      const pendiente = faltaEn(n);
      if (pendiente) {
        ir(n);
        setRevisado(true);
        setError(pendiente);
        return;
      }
    }
    const cuerpo = new FormData();
    const { nombre, documento, vehiculoId, conductorId, fecha, resultado, kilometraje, ...resto } = datos;
    cuerpo.append(
      "datos",
      JSON.stringify({
        ...resto,
        kilometraje: kilometraje.trim() ? Number(kilometraje) : null,
        ...(quien.en === "enlace" ? { nombre, documento } : { resultado }),
        ...(quien.en === "panel" && { vehiculoId, conductorId, fecha }),
        marcas: Object.entries(marcas).map(([clave, m]) => ({
          clave,
          estado: m.estado,
          nota: m.nota?.trim() || null,
          vence: m.vence || null,
        })),
      }),
    );
    for (const p of malos) cuerpo.append(`foto_${p.clave}`, marcas[p.clave].foto!.blob, `${p.clave}.jpg`);
    cuerpo.append("firma", firma!, "firma.png");
    setError(null);
    startTransition(async () => {
      enviado.current = true;
      const r = await enviar(cuerpo).catch(() => ({ ok: false as const, message: "No se pudo enviar. Revisa tu conexión e intenta de nuevo." }));
      if (!r.ok) {
        enviado.current = false;
        setError(r.message);
      }
    });
  }

  return (
    <form
      noValidate
      aria-label="Preoperacional"
      onSubmit={(e) => {
        e.preventDefault();
        seguir();
      }}
      className="mx-auto w-full max-w-2xl"
    >
      <div className="mb-5">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h2 ref={titulo} tabIndex={-1} className="scroll-mt-6 text-lg font-semibold outline-none">
            {nombres[paso]}
          </h2>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            Paso {paso + 1} de {nombres.length}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${((paso + 1) / nombres.length) * 100}%` }} />
        </div>
      </div>

      {paso === 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {quien.en === "panel" ? (
            <>
              <Field label="Vehículo *" htmlFor="preop-vehiculo">
                <SelectNative
                  value={datos.vehiculoId}
                  onChange={(e) =>
                    cambiar({ vehiculoId: e.target.value, conductorId: quien.conductorDe[e.target.value] ?? datos.conductorId })
                  }
                >
                  <option value="">Elige uno</option>
                  {quien.vehiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nombre} · {v.detalle}
                    </option>
                  ))}
                </SelectNative>
              </Field>
              <Field label="Conductor *" htmlFor="preop-conductor">
                <SelectNative value={datos.conductorId} onChange={(e) => cambiar({ conductorId: e.target.value })}>
                  <option value="">Elige uno</option>
                  {quien.conductores.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </SelectNative>
              </Field>
              <Field label="Fecha *" htmlFor="preop-fecha">
                <Input className="h-10" type="date" max={hoy} value={datos.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} />
              </Field>
            </>
          ) : quien.en === "servicio" ? (
            <p className="text-sm sm:col-span-2">
              <span className="font-semibold">{quien.vehiculo}</span> · {quien.conductor}
            </p>
          ) : (
            <>
              <Field label="Tu nombre completo *" htmlFor="preop-nombre">
                <Input className="h-10" maxLength={160} autoComplete="name" value={datos.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} />
              </Field>
              <Field label="Tu documento *" htmlFor="preop-documento">
                <Input className="h-10" maxLength={30} inputMode="numeric" value={datos.documento} onChange={(e) => cambiar({ documento: e.target.value })} />
              </Field>
            </>
          )}
          <Field label="Kilometraje" htmlFor="preop-km">
            <Input
              className="h-10"
              type="number"
              inputMode="numeric"
              min={0}
              max={5_000_000}
              placeholder="El que marca el tablero"
              value={datos.kilometraje}
              onChange={(e) => cambiar({ kilometraje: e.target.value })}
            />
          </Field>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-medium">Nivel de combustible *</legend>
            <div className="grid grid-cols-5 gap-2">
              {(Object.entries(NIVEL_COMBUSTIBLE) as [NivelDeCombustible, string][]).map(([nivel, label]) => (
                <button
                  key={nivel}
                  type="button"
                  aria-pressed={datos.combustible === nivel}
                  onClick={() => cambiar({ combustible: nivel })}
                  className="h-11 rounded-lg border border-border text-sm font-medium transition-colors hover:bg-accent aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {parte && (
        <ul className="space-y-3">
          {parte.puntos.map((p) => (
            <PuntoDelFormato
              key={p.clave}
              punto={p}
              marca={marcas[p.clave] ?? {}}
              falta={revisado ? queFalta(p, marcas[p.clave], datos.fecha) : null}
              onMarcar={(m) => marcar(p.clave, m)}
            />
          ))}
        </ul>
      )}

      {paso === ultimo && (
        <div className="space-y-5">
          <section aria-label="Lo que está malo" className="rounded-xl border border-border bg-card p-4 text-sm">
            {malos.length === 0 ? (
              <p>Todo lo revisado está bueno o no aplica.</p>
            ) : (
              <>
                <h3 className="font-medium">{malos.length === 1 ? "Un punto malo" : `${malos.length} puntos malos`}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                  {malos.map((p) => (
                    <li key={p.clave}>
                      {p.nombre}
                      {marcas[p.clave].nota?.trim() && `: ${marcas[p.clave].nota}`}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
          {quien.en !== "enlace" && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Resultado *</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {(Object.keys(RESULTADO) as ResultadoDePreoperacional[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={datos.resultado === r}
                    disabled={r === "APTO" && malos.length > 0}
                    onClick={() => cambiar({ resultado: r })}
                    className="min-h-11 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50 aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {RESULTADO[r].label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <Field label="Observaciones" htmlFor="preop-observaciones">
            <textarea
              rows={3}
              maxLength={2000}
              value={datos.observaciones}
              onChange={(e) => cambiar({ observaciones: e.target.value })}
              className="admin-control h-auto w-full py-2"
            />
          </Field>
          <Firma onFirma={setFirma} />
        </div>
      )}

      {error && (
        <Alert variant="error" className="mt-5">
          {error}
        </Alert>
      )}
      <div className="mt-6 flex justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => ir(paso - 1)} disabled={paso === 0 || enviando}>
          Atrás
        </Button>
        <Button type="submit" loading={enviando}>
          {paso < ultimo ? "Siguiente" : quien.en === "enlace" ? "Enviar inspección" : "Guardar preoperacional"}
        </Button>
      </div>
    </form>
  );
}

function PuntoDelFormato({
  punto,
  marca,
  falta,
  onMarcar,
}: {
  punto: Punto;
  marca: Marca;
  falta: string | null;
  onMarcar: (m: Marca) => void;
}) {
  const [sinFoto, setSinFoto] = useState(false);

  async function poner(archivo: File | undefined) {
    if (!archivo) return;
    setSinFoto(false);
    try {
      const blob = await fotoLigera(archivo);
      if (marca.foto) URL.revokeObjectURL(marca.foto.url);
      onMarcar({ foto: { blob, url: URL.createObjectURL(blob) } });
    } catch {
      setSinFoto(true);
    }
  }

  return (
    <li className={cn("rounded-xl border bg-card p-3", falta ? "border-destructive" : "border-border")}>
      <div role="group" aria-label={punto.nombre} className="flex items-center justify-between gap-3">
        <span className="min-w-0 text-sm font-medium">{punto.nombre}</span>
        <span className="flex shrink-0 gap-1.5">
          {BOTONES.map(({ estado, Icono, activo }) => (
            <button
              key={estado}
              type="button"
              aria-label={ESTADO_PUNTO[estado]}
              title={ESTADO_PUNTO[estado]}
              aria-pressed={marca.estado === estado}
              onClick={() => onMarcar({ estado })}
              className={cn(
                "flex size-11 items-center justify-center rounded-lg border transition-colors",
                marca.estado === estado ? activo : "border-border text-muted-foreground hover:bg-accent",
              )}
            >
              <Icono className="size-5" aria-hidden />
            </button>
          ))}
        </span>
      </div>

      {punto.pideFecha && marca.estado && marca.estado !== "NO_APLICA" && (
        <Field label={marca.estado === "BUENO" ? "Vence *" : "Vence"} htmlFor={`preop-vence-${punto.clave}`} className="mt-3">
          <Input className="h-10" type="date" value={marca.vence ?? ""} onChange={(e) => onMarcar({ vence: e.target.value })} />
        </Field>
      )}

      {marca.estado === "MALO" && (
        <div className="mt-3 flex items-start gap-3">
          <label className="relative flex size-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border border-dashed border-border text-xs text-muted-foreground focus-within:ring-2 focus-within:ring-ring hover:bg-accent">
            {marca.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={marca.foto.url} alt={`Foto de ${punto.nombre}`} className="size-full object-cover" />
            ) : (
              <>
                <Camera className="size-5" aria-hidden />
                Tomar foto
              </>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              aria-label={`Foto de ${punto.nombre}`}
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(e) => {
                void poner(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <textarea
            rows={3}
            maxLength={500}
            aria-label={`Qué tiene: ${punto.nombre}`}
            placeholder="Qué tiene (opcional)"
            value={marca.nota ?? ""}
            onChange={(e) => onMarcar({ nota: e.target.value })}
            className="admin-control h-24 min-w-0 flex-1 resize-none py-2"
          />
        </div>
      )}
      {(sinFoto || falta) && (
        <p role="alert" className="mt-2 text-xs font-medium text-destructive">
          {sinFoto ? "Esa foto no se pudo abrir. Toma otra o elige un JPG." : falta}
        </p>
      )}
    </li>
  );
}
