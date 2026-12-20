/**
 * El dialogo de Meta, abierto a mano y sin el SDK de Facebook.
 *
 * <b>Por que no se usa el SDK.</b> Chrome estreno FedCM, su API de identidad
 * federada, y el SDK la trae encendida desde el servidor de Meta -el cargador
 * viene con "fedcm_enabled":true y no hay opcion de FB.init que lo apague-.
 * Con FedCM activo el navegador atiende el `FB.login` por su cuenta, y FedCM
 * solo entiende de inicios de sesion: tira el config_id del Embedded Signup y
 * pide scope=openid. Como esta app no es de login, Meta contesta "Parece que
 * esta app no esta disponible" y conectar WhatsApp no arranca nunca.
 *
 * Costo dar con ello porque al cerrar ese aviso aparece detras el dialogo
 * correcto, asi que el fallo parece intermitente. La URL lo delataba:
 * dialog_source=fedcm.
 *
 * Abrir la ventana nosotros evita a FedCM por completo y, de paso, quita el
 * cargador de dos pasos del SDK y su espera de doce segundos.
 */

/**
 * De donde se aceptan los avisos del dialogo.
 *
 * Son varios y no uno. El alta normal habla desde www.facebook.com, pero el
 * dialogo de coexistencia -el que registra un numero que ya esta en la app de
 * WhatsApp Business- puede terminar en business.facebook.com o en
 * web.facebook.com segun por donde entre el dueno. Con un solo origen, el
 * aviso del final se descartaba sin decir nada y la pantalla contestaba "Meta
 * no devolvio la cuenta ni el numero" despues de hacer todos los pasos bien.
 *
 * Sigue siendo una lista cerrada, y eso no se relaja: cualquier iframe de la
 * pagina puede mandar un postMessage, y aqui se decide que cuenta de WhatsApp
 * queda conectada a este negocio.
 */
export const ORIGENES_META = [
  "https://www.facebook.com",
  "https://business.facebook.com",
  "https://web.facebook.com",
] as const;

/** El que se usa para construir la URL del dialogo. */
export const ORIGEN_META = ORIGENES_META[0];

export function esDeMeta(origen: string): boolean {
  return (ORIGENES_META as readonly string[]).includes(origen);
}

/** La ventana se abrio pero el dueno la cerro antes de terminar. */
export class DialogoCerrado extends Error {
  constructor() {
    super("Se cerro la ventana de Meta antes de terminar");
    this.name = "DialogoCerrado";
  }
}

/** El navegador no dejo abrir la ventana. */
export class VentanaBloqueada extends Error {
  constructor() {
    super("El navegador no dejo abrir la ventana de Meta");
    this.name = "VentanaBloqueada";
  }
}

/** La ruta que Meta redirige al terminar. Tiene que estar en la lista de
 *  "URI de redireccionamiento de OAuth validos" de la app, tal cual. */
export function uriDeRetorno(): string {
  return `${window.location.origin}/meta/callback`;
}

/** Donde y de que tamano se abre la ventana de Meta. */
function medidas(dejarALaDerecha?: number): string {
  const ancho = dejarALaDerecha ? window.innerWidth - dejarALaDerecha : 0;
  if (ancho < 500) return "popup,width=600,height=760";
  const barras = Math.max(0, window.outerHeight - window.innerHeight);
  return `popup,width=${ancho},height=${window.innerHeight},left=${window.screenX},top=${window.screenY + barras}`;
}

/**
 * Abre el dialogo y espera el codigo de un solo uso.
 *
 * <b>Llamar dentro del clic</b>, sin ningun await antes: si no, el navegador
 * trata la ventana como emergente no pedida y la bloquea.
 */
export function abrirDialogoDeMeta(opciones: {
  appId: string | null;
  apiVersion: string;
  configId: string | null;
  /** Lo que el Embedded Signup de WhatsApp necesita. Las paginas no lo usan. */
  extras?: Record<string, unknown>;
  /** Lo que ocupa a la derecha la guia: la ventana se abre en el resto de la pagina. */
  dejarALaDerecha?: number;
  /** Para poder cerrarla desde la guia. */
  alAbrir?: (ventana: Window) => void;
}): Promise<string> {
  const { appId, apiVersion, configId, extras, dejarALaDerecha, alAbrir } = opciones;

  if (!appId || !configId) {
    return Promise.reject(
      new Error("Faltan las credenciales de la app de Meta en el servidor"),
    );
  }

  const url = new URL(`${ORIGEN_META}/${apiVersion}/dialog/oauth`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("config_id", configId);
  // El codigo se cambia por el token en el servidor. Sin estas dos, Meta
  // devolveria un token de cliente, que es justo el que no se debe usar para
  // hablar en nombre del negocio.
  url.searchParams.set("response_type", "code");
  url.searchParams.set("override_default_response_type", "true");
  url.searchParams.set("redirect_uri", uriDeRetorno());
  if (extras) url.searchParams.set("extras", JSON.stringify(extras));

  const ventana = window.open(url.toString(), "mezzi_meta", medidas(dejarALaDerecha));
  if (!ventana) return Promise.reject(new VentanaBloqueada());

  alAbrir?.(ventana);

  return new Promise<string>((resolver, rechazar) => {
    let terminado = false;

    function limpiar() {
      terminado = true;
      window.removeEventListener("message", alMensaje);
      window.clearInterval(reloj);
    }

    function alMensaje(evento: MessageEvent) {
      // Solo lo que venga de nuestra propia pagina de retorno: cualquier
      // iframe puede mandar un postMessage, y aqui se decide que cuenta se
      // conecta. El aviso de Meta (WA_EMBEDDED_SIGNUP) lo escucha el boton
      // aparte, y ese si llega desde el origen de Facebook.
      if (evento.origin !== window.location.origin) return;
      const dato = evento.data as { mezzi?: string; code?: string } | null;
      if (!dato || dato.mezzi !== "meta_code") return;

      limpiar();
      if (dato.code) resolver(dato.code);
      else rechazar(new DialogoCerrado());
    }

    // Cerrar la ventana no avisa a nadie: hay que mirarlo. Sin esto, el boton
    // se quedaria girando para siempre.
    const reloj = window.setInterval(() => {
      if (terminado || !ventana.closed) return;
      limpiar();
      rechazar(new DialogoCerrado());
    }, 500);

    window.addEventListener("message", alMensaje);
  });
}
