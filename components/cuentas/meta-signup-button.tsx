"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { ANCHO_DE_LA_GUIA, GuiaDeConexion } from "@/components/cuentas/guia-de-conexion";
import { Button } from "@/components/ui/button";
import { conectarConEnlaceAction } from "@/lib/actions/conexion";
import { connectMetaAction, soltarCuentaDeWhatsappAction } from "@/lib/actions/meta";
import {
  abrirDialogoDeMeta,
  DialogoCerrado,
  esDeMeta,
  VentanaBloqueada,
} from "@/lib/facebook-sdk";
import type { MetaSetup } from "@/types";

/**
 * Conectar el WhatsApp del negocio con el Embedded Signup de Meta.
 *
 * <h3>El SDK se carga al entrar, no al pulsar</h3>
 *
 * Y no es un capricho de rendimiento. {@code connect.facebook.net/en_US/sdk.js}
 * NO es el SDK: es un cargador que descarga un segundo script. Mientras ese
 * segundo no llega, {@code window.FB} existe pero es un buzon que se limita a
 * apuntar las llamadas para repetirlas luego. Si se pulsa el boton en ese rato,
 * {@code FB.login} se apunta y se ejecuta despues, ya fuera del clic, y el
 * navegador bloquea la ventana emergente sin decir nada: el dialogo no abre y
 * no hay error que ensenar.
 *
 * Por eso se carga al montar y se espera a {@code fbAsyncInit}, que es lo unico
 * que de verdad avisa de que el SDK esta entero. Cuando el usuario pulsa, la
 * ventana se abre dentro de su clic, que es donde el navegador la permite.
 *
 * <h3>Las dos mitades de la respuesta</h3>
 *
 * El dialogo devuelve las cosas por dos caminos y hay que juntar los dos:
 *
 * <ul>
 *   <li>El <b>codigo</b> llega por el callback de FB.login.</li>
 *   <li>El <b>id de la cuenta y el del numero</b> llegan por un postMessage,
 *       que hay que estar escuchando ANTES de abrir el dialogo.</li>
 * </ul>
 *
 * Y el codigo dura 30 segundos, asi que en cuanto estan las dos mitades se
 * manda al servidor sin pasos intermedios.
 */
export function MetaSignupButton({
  businessId,
  setup,
  onConnected,
  onAmbiguous,
  modo = "api",
  etiqueta,
  conFlecha = false,
  compacto = false,
  conEnlace,
}: {
  /** En la pagina publica del enlace: conecta sin sesion y sin lo que la pide. */
  conEnlace?: string;
  businessId: string;
  setup: MetaSetup;
  onConnected?: () => void;
  /**
   * La cuenta tiene varios numeros y el dialogo no dijo cual: la cuenta
   * quedo vinculada y hay que elegir el numero en la pantalla.
   */
  onAmbiguous?: () => void;
  /** Cual de los dos dialogos de Meta se abre. */
  modo?: "api" | "coexistencia";
  etiqueta?: string;
  /** Flecha al estilo del "Comience" de Meta en Cloud API. */
  conFlecha?: boolean;
  /** Sin el texto de ayuda: para el modal de crear canal. */
  compacto?: boolean;
}) {
  const [conectando, setConectando] = useState(false);
  /** La ventana de Meta esta abierta y la guia a su lado. */
  const [guiando, setGuiando] = useState(false);
  const ventanaDeMeta = useRef<Window | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** El numero era de otra cuenta: se ofrece soltar la guardada. */
  const [otraCuenta, setOtraCuenta] = useState(false);
  const [soltando, setSoltando] = useState(false);
  const [soltada, setSoltada] = useState(false);
  const [conectado, setConectado] = useState<string | null>(null);

  // Lo que llega por postMessage, en una ref y no en estado: el callback de
  // FB.login se crea al pulsar y leeria un estado congelado.
  const datosDelDialogo = useRef<DatosDelDialogo | null>(null);

  useEffect(() => {
    if (!setup.ready) return;

    function alMensaje(evento: MessageEvent) {
      // TODO lo que llegue de un dominio de Facebook queda apuntado, antes de
      // filtrar nada.
      //
      // El log estaba despues del filtro de `type`, y por eso no servia: si el
      // dialogo de coexistencia manda un aviso con otro type, se descartaba sin
      // dejar rastro y en la consola no aparecia nada. "No llego ningun aviso"
      // y "llego uno que no reconocemos" se ven igual desde fuera, y son cosas
      // distintas. Va crudo y recortado: es lo unico que permite saber cual de
      // las dos es sin estar delante del navegador.
      if (/^https:\/\/[a-z]+\.facebook\.com$/.test(evento.origin)) {
        console.info(
          "[meta] mensaje de", evento.origin, ":",
          typeof evento.data === "string" ? evento.data.slice(0, 400) : evento.data,
        );
      }

      // Solo lo que venga de Meta: cualquier iframe de la pagina puede mandar
      // un postMessage, y aqui se decide que cuenta se conecta.
      if (!esDeMeta(evento.origin)) return;
      try {
        const dato = JSON.parse(evento.data);
        if (dato.type !== "WA_EMBEDDED_SIGNUP") return;

        // Coexistencia. Meta usa un evento distinto Y manda menos datos: solo
        // la cuenta, sin el id del numero. Tratarlo como el alta normal dejaba
        // el id en undefined y la conexion moria con "Meta no devolvio la
        // cuenta ni el numero" aunque el dialogo hubiera terminado bien.
        if (dato.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING") {
          datosDelDialogo.current = {
            wabaId: dato.data.waba_id,
            phoneNumberId: dato.data.phone_number_id ?? null,
            coexistence: true,
          };
          return;
        }

        if (dato.event === "FINISH" || dato.event === "FINISH_ONLY_WABA") {
          datosDelDialogo.current = {
            wabaId: dato.data.waba_id,
            phoneNumberId: dato.data.phone_number_id ?? null,
            coexistence: false,
          };
          return;
        }

        if (dato.event === "CANCEL") {
          datosDelDialogo.current = null;
          setError("Cerraste el dialogo antes de terminar. Puedes intentarlo de nuevo.");
          return;
        }

        // Meta tambien avisa de sus propios fallos. Sin esto se le echaba la
        // culpa al usuario ("cerraste el dialogo") por algo que no hizo.
        if (dato.event === "ERROR") {
          datosDelDialogo.current = null;
          const detalle = dato.data?.error_message;
          setError(
            detalle
              ? `Meta no pudo completar la conexion: ${detalle}`
              : "Meta no pudo completar la conexion. Intentalo de nuevo en un momento.",
          );
        }
      } catch {
        // El dialogo manda tambien mensajes que no son JSON. No es un error.
      }
    }

    window.addEventListener("message", alMensaje);
    return () => window.removeEventListener("message", alMensaje);
  }, [setup.ready]);

  function conectar() {
    setError(null);
    setOtraCuenta(false);
    setSoltada(false);
    setConectado(null);
    datosDelDialogo.current = null;

    // Sin await antes: la ventana tiene que abrirse dentro del clic o el
    // navegador la bloquea.
    const dialogo = abrirDialogoDeMeta({
      appId: setup.appId,
      apiVersion: setup.apiVersion,
      configId: setup.configId,
      extras: {
        setup: {},
        // Sesion con registro: Meta lo exige para poder onboardear numeros
        // que ya estan en la app de WhatsApp Business (coexistencia).
        sessionInfoVersion: "3",
        ...(modo === "coexistencia"
          ? { featureType: "whatsapp_business_app_onboarding" }
          : {}),
      },
      dejarALaDerecha: ANCHO_DE_LA_GUIA,
      alAbrir: (v) => {
        ventanaDeMeta.current = v;
        setGuiando(true);
      },
    });

    void (async () => {
      let code: string;
      try {
        code = await dialogo;
      } catch (e) {
        if (e instanceof VentanaBloqueada) {
          setError(
            "Tu navegador bloqueo la ventana de Meta. Permite las ventanas emergentes " +
              "para este sitio y vuelve a intentarlo.",
          );
        } else if (e instanceof DialogoCerrado) {
          setError("Cerraste el dialogo antes de terminar. Puedes intentarlo de nuevo.");
        } else {
          setError(e instanceof Error ? e.message : "No se pudo abrir el dialogo de Meta.");
        }
        return;
      } finally {
        setGuiando(false);
      }

      // Lo que llego por postMessage mientras el dueno recorria el dialogo.
      //
      // Puede no haber llegado nada, y ya no es motivo para rendirse. Ese
      // aviso viaja del popup de Meta a esta pagina y se pierde por cosas que
      // no controlamos -una extension del navegador que lo intercepta, la
      // ventana que se redirige antes de emitirlo-. Antes se contestaba "Meta
      // no devolvio la cuenta ni el numero" y se tiraba un codigo que era
      // perfectamente valido.
      //
      // Con el codigo basta: el servidor lo cambia por un token y al token se
      // le puede preguntar sobre que cuenta le dieron permiso. Solo si eso
      // tampoco sale, el servidor responde que hay que repetir el dialogo.
      const datos = datosDelDialogo.current ?? {
        wabaId: null,
        phoneNumberId: null,
        coexistence: modo === "coexistencia",
      };

      if (!datosDelDialogo.current) {
        console.info("[meta] no llego el aviso del dialogo: se manda el codigo solo");
      }

      setConectando(true);
      try {
        // Server action, no fetch: el backend no es visible desde el
        // navegador y el token de la sesion vive en la cookie del servidor.
        const r = conEnlace
          ? await conectarConEnlaceAction(conEnlace, { code, ...datos })
          : await connectMetaAction(businessId, { code, ...datos });
        if (r.ambiguous) {
          // Varios numeros en la cuenta y ninguno elegido. No se coge el
          // primero: la pantalla los lista y el dueno dice cual.
          onAmbiguous?.();
        } else if (r.error) {
          setError(r.error);
          // Soltar la cuenta anterior pide sesion: en el enlace no se ofrece.
          setOtraCuenta(!conEnlace && !!r.otraCuenta);
        } else {
          // El numero legible puede faltar sin que la conexion haya fallado.
          setConectado(r.displayNumber ?? "");
          onConnected?.();
        }
      } finally {
        setConectando(false);
      }
    })();
  }

  async function soltar() {
    setSoltando(true);
    try {
      const r = await soltarCuentaDeWhatsappAction(businessId);
      if (r.ok) {
        setError(null);
        setOtraCuenta(false);
        setSoltada(true);
      } else {
        setError(r.error);
      }
    } finally {
      setSoltando(false);
    }
  }

  if (!setup.ready) {
    return (
      <Alert variant="info">
        Falta configurar las credenciales de la app de Meta en el servidor. Sin ellas no se
        puede conectar una cuenta de WhatsApp.
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="error">{error}</Alert>}

      {otraCuenta && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Si ya desconectaste los numeros de la cuenta anterior, suéltala y vuelve a pulsar
            «{etiqueta ?? "Comenzar"}» para conectar el numero nuevo.
          </p>
          <Button type="button" variant="secondary" onClick={soltar} disabled={soltando}>
            {soltando && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {soltando ? "Soltando..." : "Soltar la cuenta anterior"}
          </Button>
        </div>
      )}

      {soltada && (
        <Alert variant="success">
          Listo, la cuenta anterior ya no esta. Pulsa «{etiqueta ?? "Comenzar"}» otra vez y elige el
          numero nuevo.
        </Alert>
      )}

      {conectado !== null && (
        <Alert variant="success">
          Cuenta conectada{conectado ? ` con el numero ${conectado}` : ""}. Ya puedes
          recibir y contestar mensajes desde la bandeja.
        </Alert>
      )}

      {guiando && (
        <GuiaDeConexion
          businessId={businessId}
          modo={modo}
          sinPreguntas={!!conEnlace}
          onMostrarMeta={() => ventanaDeMeta.current?.focus()}
          onCerrar={() => {
            ventanaDeMeta.current?.close();
            setGuiando(false);
          }}
        />
      )}

      <Button type="button" onClick={conectar} disabled={conectando}>
        {conectando && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {conectando ? "Conectando..." : (etiqueta ?? "Comenzar")}
        {conFlecha && !conectando && <ArrowRight aria-hidden />}
      </Button>

      {!compacto && (
        <p className="text-xs text-muted-foreground">
          Se abre una ventana de Meta. Eliges la cuenta y el numero.
          {modo === "coexistencia" &&
            " El celular con WhatsApp Business sigue funcionando a la vez."}
        </p>
      )}
    </div>
  );
}

/**
 * Lo que el dialogo devuelve por postMessage.
 *
 * El id del numero es opcional a proposito: el flujo de coexistencia no lo
 * manda, y el servidor lo resuelve preguntando por los numeros de la cuenta.
 */
interface DatosDelDialogo {
  /** null cuando el aviso del dialogo no llego: lo resuelve el servidor con el token. */
  wabaId: string | null;
  phoneNumberId: string | null;
  coexistence: boolean;
}


