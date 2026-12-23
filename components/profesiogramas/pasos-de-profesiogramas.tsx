"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check } from "lucide-react";

import { guardarFuenteAction, procesarPendientesAction, sincronizarAction } from "@/lib/actions/profesiogramas";
import { fechaCorta } from "@/lib/profesiogramas";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { DocumentoDeProfesiograma, FuenteDeProfesiogramas } from "@/types";

/** De a pocos por llamada: cada documento es una lectura de la IA y asi el avance se ve. */
const POR_TANDA = 2;

type Aviso = { tipo: "success" | "error"; texto: string } | null;

/**
 * Lo que hay que hacer para que el bot pueda contestar, en orden: conectar,
 * traer, leer y validar. Se ve en que paso va y solo ese muestra su boton.
 */
export function PasosDeProfesiogramas({
  businessId,
  documentos,
  fuente,
}: {
  businessId: string;
  documentos: DocumentoDeProfesiograma[];
  fuente: FuenteDeProfesiogramas | null;
}) {
  const [cambiando, setCambiando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [trayendo, traer] = useTransition();
  const [leidos, setLeidos] = useState<number | null>(null);
  const seguir = useRef(false);

  // Al salir de la pantalla no se piden mas lecturas.
  useEffect(() => () => void (seguir.current = false), []);

  const activos = documentos.filter((d) => d.activoEnFuente && d.estadoUltima);
  const cuantos = (e: DocumentoDeProfesiograma["estadoUltima"]) => activos.filter((d) => d.estadoUltima === e).length;
  const porLeer = cuantos("PROCESSING");
  const porRevisar = cuantos("REVIEW_REQUIRED");
  const validados = cuantos("VALIDATED_ACTIVE");
  const fallaron = cuantos("FAILED");

  const conectada = Boolean(fuente?.configurada);
  const hayDocumentos = activos.length > 0;
  const leyendo = leidos !== null;
  // Un archivo subido a mano deja seguir aunque la intranet no este conectada.
  const actual = !conectada && !hayDocumentos ? 1 : !hayDocumentos ? 2 : porLeer > 0 || leyendo ? 3 : porRevisar > 0 ? 4 : 0;

  function traerDocumentos() {
    setAviso(null);
    traer(async () => {
      const r = await sincronizarAction(businessId);
      setAviso(r.ok ? { tipo: "success", texto: r.valor } : { tipo: "error", texto: r.message });
    });
  }

  async function leerTodos() {
    setAviso(null);
    seguir.current = true;
    let van = 0;
    setLeidos(0);
    try {
      while (seguir.current) {
        const r = await procesarPendientesAction(businessId, POR_TANDA);
        if (!r.ok) {
          setAviso({ tipo: "error", texto: `${r.message}. Ya se leyeron ${van}; puedes seguir donde quedó.` });
          return;
        }
        if (r.valor === 0) break;
        van += r.valor;
        setLeidos(van);
      }
      setAviso({ tipo: "success", texto: `Se leyeron ${van}. Ahora revísalos y valídalos.` });
    } catch {
      setAviso({ tipo: "error", texto: `Se cortó la conexión. Ya se leyeron ${van}; puedes seguir donde quedó.` });
    } finally {
      seguir.current = false;
      setLeidos(null);
    }
  }

  const ultima = fuente?.ultima;
  return (
    <section className="space-y-3" aria-label="Preparar los profesiogramas">
      <div>
        <h2 className="text-base font-semibold">{actual === 0 ? "Todo al día" : "Lo que falta para que el bot conteste"}</h2>
        <p className="text-sm text-muted-foreground">
          {actual === 0
            ? "Cada madrugada se buscan cambios. Si uno cambia, vuelve a aparecer aquí para revisarlo."
            : "Son cuatro pasos. El bot solo usa los profesiogramas que una persona ya validó."}
        </p>
      </div>

      {aviso && <Alert variant={aviso.tipo}>{aviso.texto}</Alert>}

      <Card className="divide-y divide-border">
        <Paso
          n={1}
          titulo="Conecta la intranet"
          hecho={conectada}
          actual={actual === 1}
          detalle={
            conectada
              ? `Conectada con el usuario ${fuente?.usuario ?? ""}.`
              : "Con el mismo usuario con el que entras a la intranet. Solo se lee: nunca se cambia nada allá."
          }
          accion={
            (conectada || actual !== 1) && (
              <Button size="sm" variant="outline" onClick={() => setCambiando(!cambiando)}>
                {cambiando ? "Cerrar" : conectada ? "Cambiar" : "Conectar"}
              </Button>
            )
          }
        >
          {(actual === 1 || cambiando) && (
            <Conexion businessId={businessId} fuente={fuente} alGuardar={() => setCambiando(false)} />
          )}
        </Paso>

        <Paso
          n={2}
          titulo="Trae los documentos"
          hecho={hayDocumentos && Boolean(fuente?.ultimaBuena || !conectada)}
          actual={actual === 2}
          detalle={
            trayendo
              ? "Bajando los archivos. La primera vez puede tardar varios minutos; no cierres esta página."
              : ultima?.resultado === "FAILED"
                ? `La última vez no se pudo: ${ultima.resumen ?? "la intranet no respondió"}`
                : hayDocumentos
                  ? `${activos.length} profesiogramas${ultima ? ` · última vez ${fechaCorta(ultima.terminada ?? ultima.iniciada)}` : ""}`
                  : "Se bajan todos los profesiogramas activos de la intranet."
          }
          accion={
            conectada && (
              <Button size="sm" variant={actual === 2 ? "primary" : "outline"} loading={trayendo} disabled={leyendo} onClick={traerDocumentos}>
                {hayDocumentos ? "Buscar cambios" : "Traer documentos"}
              </Button>
            )
          }
        />

        <Paso
          n={3}
          titulo="Que la IA los lea"
          hecho={hayDocumentos && porLeer === 0 && !leyendo}
          actual={actual === 3}
          detalle={
            leyendo
              ? `Leyendo… van ${leidos}, faltan ${porLeer}. Deja esta página abierta.`
              : !hayDocumentos
                ? "Encuentra los cargos y sus exámenes en cada archivo."
                : porLeer > 0
                  ? `${porLeer === 1 ? "Falta" : "Faltan"} ${porLeer} de ${activos.length}. Puedes parar y seguir después.`
                  : `${activos.length - fallaron} leídos${fallaron ? ` · ${fallaron} no se pudieron leer` : ""}`
          }
          accion={
            leyendo ? (
              <Button size="sm" variant="outline" onClick={() => (seguir.current = false)}>
                Parar
              </Button>
            ) : (
              porLeer > 0 && (
                <Button size="sm" disabled={trayendo} onClick={leerTodos}>
                  Leer {porLeer === 1 ? "el que falta" : `los ${porLeer}`}
                </Button>
              )
            )
          }
        >
          {hayDocumentos && porLeer > 0 && <Avance hechos={activos.length - porLeer} total={activos.length} nombre="Leídos" />}
        </Paso>

        <Paso
          n={4}
          titulo="Revisa y valida"
          hecho={hayDocumentos && porLeer === 0 && porRevisar === 0 && validados > 0}
          actual={actual === 4}
          detalle={
            validados + porRevisar === 0
              ? "Una persona compara lo leído con el archivo y lo aprueba."
              : `${validados} validados${porRevisar ? ` · ${porRevisar} por revisar, en la lista de abajo` : ""}`
          }
        >
          {porRevisar > 0 && (
            <Avance hechos={validados} total={validados + porRevisar} nombre="Validados" />
          )}
        </Paso>
      </Card>
    </section>
  );
}

function Paso({
  n,
  titulo,
  detalle,
  hecho,
  actual,
  accion,
  children,
}: {
  n: number;
  titulo: string;
  detalle: string;
  hecho: boolean;
  actual: boolean;
  accion?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex gap-3.5 px-4 py-4 sm:px-5" aria-current={actual ? "step" : undefined}>
      <span
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
          hecho
            ? "bg-[var(--success)]/12 text-[var(--success)]"
            : actual
              ? "bg-primary text-primary-foreground"
              : "border border-border text-muted-foreground",
        )}
      >
        {hecho ? <Check className="size-3.5" aria-label="Listo" /> : n}
      </span>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-56">
            <h3 className={cn("text-sm font-medium", !hecho && !actual && "text-muted-foreground")}>{titulo}</h3>
            <p className="text-sm text-muted-foreground">{detalle}</p>
          </div>
          {accion}
        </div>
        {children}
      </div>
    </div>
  );
}

function Avance({ hechos, total, nombre }: { hechos: number; total: number; nombre: string }) {
  return (
    <div
      role="progressbar"
      aria-label={nombre}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={hechos}
      className="h-1.5 overflow-hidden rounded-full bg-border"
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(hechos / total) * 100}%` }} />
    </div>
  );
}

function Conexion({
  businessId,
  fuente,
  alGuardar,
}: {
  businessId: string;
  fuente: FuenteDeProfesiogramas | null;
  alGuardar: () => void;
}) {
  const [baseUrl, setBaseUrl] = useState(fuente?.baseUrl ?? "");
  const [usuario, setUsuario] = useState(fuente?.usuario ?? "");
  const [clave, setClave] = useState("");
  const [macro, setMacro] = useState(fuente?.macroProceso ?? "3");
  const [sub, setSub] = useState(fuente?.subdocumento ?? "14");
  const [habilitada, setHabilitada] = useState(fuente?.habilitada || !fuente?.configurada);
  const [error, setError] = useState<string | null>(null);
  const [guardando, start] = useTransition();

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await guardarFuenteAction(businessId, {
        baseUrl: direccion(baseUrl),
        usuario,
        clave,
        macroProceso: macro,
        subdocumento: sub,
        habilitada,
      });
      if (r.ok) {
        setClave("");
        alGuardar();
      } else setError(r.message);
    });
  }

  return (
    <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-2">
      <Field label="Dirección de la intranet" htmlFor="prof-direccion" className="sm:col-span-2">
        <Input placeholder="intranet.tuempresa.com" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
      </Field>
      <Field label="Usuario" htmlFor="prof-usuario">
        <Input value={usuario} autoComplete="off" onChange={(e) => setUsuario(e.target.value)} />
      </Field>
      <Field label="Clave" htmlFor="prof-clave" hint="Se guarda cifrada y no se vuelve a mostrar.">
        <Input
          type="password"
          autoComplete="new-password"
          placeholder={fuente?.configurada ? "Vacía: sigue la misma" : ""}
          value={clave}
          onChange={(e) => setClave(e.target.value)}
        />
      </Field>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm sm:col-span-2">
        <Checkbox checked={habilitada} onChange={(e) => setHabilitada(e.target.checked)} />
        Buscar cambios cada madrugada
      </label>
      <details className="text-sm sm:col-span-2">
        <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Opciones avanzadas</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="Número del proceso" htmlFor="prof-proceso" hint="Medicina Laboral es el 3.">
            <Input inputMode="numeric" value={macro} onChange={(e) => setMacro(e.target.value)} />
          </Field>
          <Field label="Número del tipo de documento" htmlFor="prof-tipo-doc" hint="Profesiogramas es el 14.">
            <Input inputMode="numeric" value={sub} onChange={(e) => setSub(e.target.value)} />
          </Field>
        </div>
      </details>
      {error && (
        <div className="sm:col-span-2">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" loading={guardando}>
          {fuente?.configurada ? "Guardar cambios" : "Conectar"}
        </Button>
      </div>
    </form>
  );
}

/** La gente pega "intranet.com/admin/index.php": sirve solo el sitio, y siempre por https. */
export function direccion(texto: string): string {
  const t = texto.trim();
  if (!t) return "";
  try {
    return new URL(/^[a-z]+:\/\//i.test(t) ? t : `https://${t}`).origin;
  } catch {
    return t;
  }
}
