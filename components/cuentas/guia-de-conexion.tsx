"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles } from "lucide-react";

import { preguntarAlAsistente } from "@/lib/actions/asistente";
import { cn } from "@/lib/utils";

/** El ancho del panel: la ventana de Meta se abre en el resto de la pagina. */
export const ANCHO_DE_LA_GUIA = 360;

type DocumentPictureInPictureApi = { requestWindow: (o: { width: number; height: number }) => Promise<Window> };

type Paso = readonly [titulo: string, detalle: string];

const ENTRAR: Paso = ["Entra a Facebook", "Usa la cuenta que administra tu empresa. La contraseña la escribes tú; yo no la leo."];
const PERMISO: Paso = ["Deja entrar a fuldu", "Pulsa «Continuar como…» con tu nombre. Es el permiso para recibir y responder tus mensajes."];
const EMPRESA: Paso = ["Elige tu empresa", "Selecciona el portafolio comercial de tu negocio. Si no hay ninguno, créalo con el nombre, el correo y el país reales."];
const PERMISOS: Paso = ["Revisa y confirma", "Deja marcados todos los permisos y pulsa continuar. Si quitas alguno, los mensajes no llegan."];
const LISTO: Paso = ["Listo", "Pulsa finalizar. La ventana se cierra sola y reviso la conexión."];

/** Los mismos pasos que acompanan la ventana de Meta en la app de Mac. */
const CAMINOS = {
  api: {
    antes: [
      "Una cuenta de Facebook que administre tu empresa.",
      "Un número que NO esté en ningún WhatsApp.",
      "Que ese número pueda recibir un SMS o una llamada.",
    ],
    pasos: [
      ENTRAR, PERMISO, EMPRESA,
      ["Cuenta de WhatsApp Business", "Crea una nueva o elige la que ya tienes. El nombre visible debe ser el de tu negocio: Meta lo revisa."],
      ["Agrega y verifica el número", "Escribe el número con el país (+57) y pide el código por SMS o llamada."],
      PERMISOS, LISTO,
    ] as readonly Paso[],
  },
  coexistencia: {
    antes: [
      "Una cuenta de Facebook que administre tu empresa.",
      "WhatsApp Business actualizado, con el número en uso hace al menos 7 días.",
      "El celular a la mano y con internet.",
    ],
    pasos: [
      ENTRAR, PERMISO, EMPRESA,
      ["Conecta tu celular", "Escribe el número de tu WhatsApp Business. En el celular te llega un mensaje de Meta: ábrelo y escanea el código de la ventana."],
      PERMISOS, LISTO,
    ] as readonly Paso[],
  },
} as const;

/**
 * El panel que acompana la ventana de Meta, a su derecha, como en la app de
 * Mac. La web no puede leer esa ventana: la persona marca en que paso va.
 */
export function GuiaDeConexion({
  businessId,
  modo,
  onMostrarMeta,
  onCerrar,
  sinPreguntas = false,
}: {
  /** Preguntarle a Duu pide sesion. */
  sinPreguntas?: boolean;
  businessId: string;
  modo: "api" | "coexistencia";
  /** Trae al frente la ventana de Meta. */
  onMostrarMeta: () => void;
  onCerrar: () => void;
}) {
  const ventana = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState(0);
  const [duda, setDuda] = useState("");
  const [respuesta, setRespuesta] = useState<string | null>(null);
  const [preguntando, setPreguntando] = useState(false);
  const { antes, pasos } = CAMINOS[modo];

  const [flotante, setFlotante] = useState<Window | null>(null);

  // Chrome: una ventana flotante que se queda encima de Meta aunque Meta
  // se abra en pantalla completa o en otra pestana. Pide el clic reciente.
  useEffect(() => {
    const api = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi }).documentPictureInPicture;
    if (!api) return;
    let cerrada = false;
    let ventanaPip: Window | null = null;
    api
      .requestWindow({ width: ANCHO_DE_LA_GUIA + 40, height: 680 })
      .then((w) => {
        if (cerrada) return w.close();
        for (const hoja of Array.from(document.styleSheets)) {
          try {
            const css = Array.from(hoja.cssRules).map((r) => r.cssText).join("");
            const el = w.document.createElement("style");
            el.textContent = css;
            w.document.head.appendChild(el);
          } catch {
            if (hoja.href) {
              const l = w.document.createElement("link");
              l.rel = "stylesheet";
              l.href = hoja.href;
              w.document.head.appendChild(l);
            }
          }
        }
        w.document.documentElement.className = document.documentElement.className;
        w.addEventListener("pagehide", () => setFlotante(null));
        ventanaPip = w;
        setFlotante(w);
      })
      .catch(() => {});
    return () => {
      cerrada = true;
      ventanaPip?.close();
    };
  }, []);

  // Modal propio para quedar por encima del modal de "Crear canal".
  useEffect(() => {
    const d = ventana.current;
    if (d && !d.open) d.showModal?.();
  }, [flotante]);

  async function preguntar() {
    if (preguntando) return;
    setPreguntando(true);
    try {
      const r = await preguntarAlAsistente(
        businessId,
        `Estoy conectando WhatsApp a fuldu con la ventana de Meta (registro integrado). Voy en el paso «${pasos[actual][0]}».\n` +
          `Mi duda: ${duda.trim() || "¿Qué hago en este paso?"}\n` +
          "Responde en máximo 5 líneas, en español sencillo. No consultes datos del negocio ni hagas acciones.",
        [],
      );
      setRespuesta(r.error ?? r.respuesta ?? "");
      setDuda("");
    } catch {
      setRespuesta("No hubo respuesta. Intenta de nuevo.");
    } finally {
      setPreguntando(false);
    }
  }

  const panel = (
    <>
      <header className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/duu.png" alt="" className="h-11 w-auto" />
        <div className="flex-1">
          <h2 className="text-base font-semibold">Te guío paso a paso</h2>
          <p className="text-xs text-muted-foreground">Paso {actual + 1} de {pasos.length}</p>
        </div>
        <button type="button" onClick={onCerrar} className="rounded-full border border-border px-3 py-1 text-sm">
          Cerrar
        </button>
      </header>

      {/* El panel solo se pinta tras un clic: aqui window ya existe. */}
      {window.location.hostname === "localhost" && (
        <p className="mt-3 text-xs text-destructive">
          Desde localhost, Meta bloquea la conexión («URL bloqueada»). Conéctalo desde la web publicada.
        </p>
      )}

      <div className="mt-3">
        <button
          type="button"
          onClick={onMostrarMeta}
          className="h-10 w-full rounded-full border border-border text-sm font-semibold"
        >
          Mostrar la ventana de Meta
        </button>
        <p className="mt-2 text-xs text-muted-foreground">
          {flotante
            ? "Esta ventana se queda encima de Meta. Muévela donde no tape el formulario."
            : "¿Se abrió en otra pestaña? Cierra esto, sal de pantalla completa (⌃⌘F) y vuelve a pulsar Comience."}
        </p>
      </div>

      <ol className="mt-3 flex-1 space-y-1 overflow-y-auto">
        {pasos.map(([titulo, detalle], i) => (
          <li key={titulo}>
            <button
              type="button"
              aria-current={i === actual ? "step" : undefined}
              onClick={() => setActual(i)}
              className={cn("flex w-full gap-3 rounded-xl p-2.5 text-left", i === actual && "bg-[#3988e5]/10")}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  i === actual ? "bg-[#3988e5] text-white" : "bg-muted text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <span className="text-sm">
                <span className={cn("block", i === actual ? "font-semibold" : "text-muted-foreground")}>{titulo}</span>
                {i === actual && <span className="mt-1 block text-[13px]">{detalle}</span>}
                {i === actual && i === 0 && (
                  <span className="mt-2 block text-xs text-muted-foreground">
                    <span className="font-semibold">Ten a la mano:</span>
                    {antes.map((a) => <span key={a} className="mt-1 block">• {a}</span>)}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {actual < pasos.length - 1 && (
        <button type="button" onClick={() => setActual(actual + 1)} className="mt-2 self-end text-sm font-medium text-[#3988e5]">
          Siguiente paso
        </button>
      )}

      {respuesta && (
        <p role="status" className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-[13px]">
          {respuesta}
        </p>
      )}
      {!sinPreguntas && (
      <form
        className="mt-3 space-y-2 border-t border-border pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          void preguntar();
        }}
      >
        <input
          value={duda}
          onChange={(e) => setDuda(e.target.value)}
          placeholder="¿Te trabaste? Escribe tu duda..."
          aria-label="Escribe tu duda"
          className="h-10 w-full rounded-xl border border-border bg-transparent px-3 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={preguntando}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#3988e5] text-sm font-semibold text-white disabled:opacity-50"
        >
          <Sparkles className="size-4" aria-hidden />
          {preguntando ? "Pensando..." : "Pregúntale a Duu"}
        </button>
      </form>
      )}
    </>
  );

  // Flotando encima de Meta, aunque Meta se haya abierto como pestana.
  if (flotante) {
    return createPortal(
      <div className="flex h-dvh flex-col bg-card p-4 text-foreground">{panel}</div>,
      flotante.document.body,
    );
  }

  return (
    <dialog
      ref={ventana}
      aria-label="Guía de conexión"
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 flex h-dvh max-h-none max-w-full flex-col border-l border-border bg-card p-4 text-foreground backdrop:bg-black/40"
      style={{ width: ANCHO_DE_LA_GUIA }}
    >
      {panel}
    </dialog>
  );
}
