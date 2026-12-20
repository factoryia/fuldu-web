"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Cpu, Play, Power, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";

import {
  borrarModeloAction,
  encenderModeloAction,
  guardarModeloAction,
  probarModeloAction,
  type ModeloState,
} from "@/lib/actions/modelo-ia";
import { Alert } from "@/components/ui/alert";
import { PROVEEDORES_IA, proveedorDeDireccion, proveedorPorId } from "@/lib/proveedores-ia";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { ModeloDeIa } from "@/types";

const inicial: ModeloState = {};

/**
 * El servidor de modelos propio del negocio.
 *
 * Tres casillas y un boton de probar. Probar va ANTES de guardar y no despues:
 * las tres cosas que se pueden escribir mal fallan mucho mas tarde -cuando un
 * cliente ya escribio- y con errores que no nombran ninguna de las tres.
 */
export function ModeloDeIaForm({
  businessId,
  actual,
  proveedor,
}: {
  businessId: string;
  actual: ModeloDeIa | null;
  /** Proveedor con el que llegar prellenado (?proveedor=openai). Solo sin configuracion guardada. */
  proveedor?: string;
}) {
  const sugerido = actual ? null : proveedorPorId(proveedor);
  const [prueba, probar, probando] = useActionState(
    probarModeloAction.bind(null, businessId),
    inicial,
  );
  const [guardado, guardar, guardando] = useActionState(
    guardarModeloAction.bind(null, businessId),
    inicial,
  );
  const [pendiente, startTransition] = useTransition();
  const [baseUrl, setBaseUrl] = useState(actual?.baseUrl ?? sugerido?.baseUrl ?? "");
  const [modelo, setModelo] = useState(actual?.modelo ?? sugerido?.modelo ?? "");
  const elegido = proveedorDeDireccion(baseUrl) ?? (sugerido?.id === "propio" ? sugerido : null);
  // La llave TAMBIEN va en estado, y no es un capricho: React 19 vacia los
  // campos no controlados en cuanto termina una accion de formulario. Como
  // aqui se prueba antes de guardar, el resultado era que la prueba salia
  // bien -con la llave escrita- y el guardado justo despues fallaba con
  // "Falta la llave del servidor", que es un mensaje cierto y desconcertante:
  // el usuario acababa de escribirla y la veia desaparecer sin tocarla.
  const [llave, setLlave] = useState("");

  // Los dos formularios comparten las mismas casillas: se prueba exactamente
  // lo que se va a guardar. Con formularios separados se acaba probando una
  // cosa y guardando otra.
  const campos = (
    <div className="space-y-4">
      {/*
        Un clic por proveedor: rellena la direccion y un modelo que funciona
        con las herramientas del agente. Escribir "https://api.openai.com" a
        mano es donde mas se equivoca la gente -con /v1, sin https, con una
        barra de mas-.
      */}
      <div>
        <p className="text-sm font-medium">Proveedor</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PROVEEDORES_IA.map((p) => {
            const activo = elegido?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={activo}
                onClick={() => {
                  setBaseUrl(p.baseUrl);
                  setModelo(p.modelo);
                }}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                  activo
                    ? "border-primary bg-primary/10 font-medium text-foreground"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {p.nombre}
              </button>
            );
          })}
        </div>
        {elegido && (
          <p className="mt-2 text-xs text-muted-foreground">
            {elegido.nota}{" "}
            {elegido.llaves && (
              <a
                href={elegido.llaves}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground underline underline-offset-2"
              >
                Consigue tu llave de {elegido.nombre}
              </a>
            )}
          </p>
        )}
      </div>

      <Campo
        etiqueta="Direccion del servidor"
        nombre="baseUrl"
        valor={baseUrl}
        onChange={setBaseUrl}
        placeholder="https://ia.tuempresa.com"
        ayuda="Sin el /v1 del final; si lo pones, se quita solo. Tiene que ser https."
      />
      <Campo
        etiqueta="Llave del servidor"
        nombre="apiKey"
        tipo="password"
        valor={llave}
        onChange={setLlave}
        placeholder={actual ? `Guardada (${actual.pistaDeLaLlave})` : "La llave de tu servidor"}
        ayuda={
          actual
            ? "Dejala en blanco para conservar la que ya esta guardada."
            : "Viaja en cada peticion. Por eso la direccion tiene que ser https."
        }
      />
      <Campo
        etiqueta="Nombre del modelo"
        nombre="modelo"
        valor={modelo}
        onChange={setModelo}
        placeholder="gemma3:4b"
        ayuda="Exactamente como lo llama ese servidor."
      />
    </div>
  );

  const resultado = prueba.prueba;
  const enUso = Boolean(actual?.activo);

  // Guardada ya, fuera de la pantalla. Una llave no tiene por que quedarse en
  // el DOM despues de que el servidor la tenga; y ademas el campo vacio con el
  // "Guardada (****1234)" de fondo dice mejor lo que pasa.
  const ultimoGuardado = useRef(guardado.guardadoAt);
  useEffect(() => {
    if (guardado.guardadoAt && guardado.guardadoAt !== ultimoGuardado.current) {
      ultimoGuardado.current = guardado.guardadoAt;
      setLlave("");
    }
  }, [guardado.guardadoAt]);

  return (
    <div className="space-y-6">
      {/*
        Que modelo contesta AHORA MISMO, dicho sin rodeos y arriba del todo.

        Sin esto no habia forma de saberlo: se guardaba una configuracion y no
        quedaba ninguna senal de si de verdad se estaba usando. Y es
        precisamente lo que hay que poder comprobar —quien pone su propio
        servidor lo hace para que sus conversaciones no salgan de ahi, asi que
        "creo que si" no vale—.
      */}
      <div
        className={
          enUso
            ? "rounded-xl border border-primary/30 bg-primary/[0.04] p-4"
            : "rounded-xl border border-border bg-muted/40 p-4"
        }
      >
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Ahora mismo contesta
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm font-medium">
          <Cpu className="size-4 shrink-0" aria-hidden />
          {enUso ? (
            <>
              <span className="font-mono">{actual!.modelo}</span>
              <span className="font-normal text-muted-foreground">
                en {actual!.baseUrl.replace(/^https?:\/\//, "")}
              </span>
            </>
          ) : (
            <span>El modelo de fuldu</span>
          )}
        </p>
        {actual && !actual.activo && (
          <p className="mt-1 text-xs text-muted-foreground">
            Tu servidor esta configurado pero apagado. Enciendelo abajo.
          </p>
        )}
      </div>

      <form action={probar} className="space-y-4">
        {campos}

        {prueba.error && <Alert variant="error">{prueba.error}</Alert>}
        {guardado.error && <Alert variant="error">{guardado.error}</Alert>}

        {resultado && (
          <Alert variant={resultado.funciona ? "success" : "error"}>
            {resultado.funciona ? (
              <>
                Contesto en {(resultado.milisegundos / 1000).toFixed(1)}s:{" "}
                <strong>{resultado.respuesta}</strong>
                {resultado.milisegundos > 8000 && (
                  <>
                    {" "}
                    — Eso es demasiado para contestar un WhatsApp: quien
                    pregunta ya se fue. Casi siempre no es que el modelo sea
                    grande, sino que el servidor lo <strong>descarga de la
                    memoria</strong> tras unos minutos sin uso y tiene que
                    volver a subirlo. Medido en un Ollama real: 65 segundos la
                    primera vez, 2,7 con el modelo ya cargado. En Ollama se
                    arregla con <code className="font-mono">OLLAMA_KEEP_ALIVE=-1</code>.
                    Vuelve a pulsar Probar ahora mismo: si baja de golpe, era
                    eso.
                  </>
                )}
              </>
            ) : (
              resultado.error
            )}
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant="secondary" disabled={probando}>
            <Play className="size-3.5" aria-hidden />
            {probando ? "Probando..." : "Probar"}
          </Button>

          <Button type="submit" formAction={guardar} disabled={guardando || probando}>
            {guardando ? "Guardando..." : actual ? "Guardar cambios" : "Usar este modelo"}
          </Button>

          <span className="text-xs text-subtle">Probar no guarda nada.</span>
        </div>
      </form>

      {actual && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button
            variant="ghost"
            disabled={pendiente}
            onClick={() =>
              startTransition(async () => {
                const r = await encenderModeloAction(businessId, !actual.activo);
                if (r.error) toast.error(r.error);
                else
                  toast.success(
                    actual.activo
                      ? "Apagado. Este negocio vuelve al modelo de fuldu."
                      : "Encendido. Este negocio ya usa tu servidor.",
                  );
              })
            }
          >
            <Power className="size-3.5" aria-hidden />
            {actual.activo ? "Apagar y usar el de fuldu" : "Encender"}
          </Button>

          <Button
            variant="ghost"
            disabled={pendiente}
            onClick={() =>
              startTransition(async () => {
                const r = await borrarModeloAction(businessId);
                if (r.error) toast.error(r.error);
                else toast.success("Quitado. Se borro tambien la llave.");
              })
            }
          >
            <Trash2 className="size-3.5" aria-hidden />
            Quitar
          </Button>
        </div>
      )}
    </div>
  );
}

function Campo({
  etiqueta,
  nombre,
  ayuda,
  placeholder,
  tipo = "text",
  valor,
  onChange,
}: {
  etiqueta: string;
  nombre: string;
  ayuda: string;
  placeholder: string;
  tipo?: string;
  valor?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{etiqueta}</span>
      <input
        name={nombre}
        type={tipo}
        value={valor}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary"
      />
      <span className="block text-xs text-muted-foreground">{ayuda}</span>
    </label>
  );
}

