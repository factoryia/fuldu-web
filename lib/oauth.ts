import "server-only";

/**
 * Los proveedores con los que se puede entrar a mezzi.
 *
 * X no esta, y no es un olvido: X no ofrece OpenID Connect ni garantiza un
 * correo verificado, asi que no puede decir de forma fiable QUIEN entra. Un
 * boton de acceso que no puede cumplir eso es peor que no tenerlo.
 */
export const PROVEEDORES = ["google", "apple"] as const;

export type Proveedor = (typeof PROVEEDORES)[number];

export function esProveedor(v: string): v is Proveedor {
  return (PROVEEDORES as readonly string[]).includes(v);
}

/**
 * El client id de cada proveedor, tal como lo ve el navegador.
 *
 * Los client id NO son secretos -viajan en la URL del dialogo-. El
 * client-secret si, y ese vive solo en el backend Java, que es quien canjea el
 * codigo. Aqui nunca hace falta.
 */
export function clientId(p: Proveedor): string | null {
  const v = p === "google"
    ? process.env.LOGIN_GOOGLE_CLIENT_ID
    : process.env.LOGIN_APPLE_CLIENT_ID;
  return v?.trim() || null;
}

/** Si el boton se puede ofrecer. Sin credenciales, no se pinta. */
export function configurado(p: Proveedor): boolean {
  return clientId(p) !== null;
}

export function proveedoresActivos(): Proveedor[] {
  return PROVEEDORES.filter(configurado);
}

/**
 * El origen desde el que se esta sirviendo esto ahora mismo.
 *
 * Se saca de la peticion y no de una variable de entorno porque una variable
 * mas es una variable mas que alguien tiene que acordarse de poner, y si la
 * pone mal el sintoma es "redirect_uri_mismatch": un error que no dice cual de
 * las dos cadenas esta mal ni donde. Detras de Caddy la peticion llega por
 * http y con el host interno, asi que hay que mirar las cabeceras que pone el
 * proxy.
 *
 * No es un agujero que el Host se pueda falsear: un origen inventado no esta
 * registrado en la consola del proveedor y el dialogo lo rechaza antes de
 * ensenar nada. Y las redirecciones de vuelta se construyen contra la URL real
 * de la peticion, no contra esto.
 */
export function origenDe(req: Request): string {
  const fijado = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (fijado) return fijado;

  const h = req.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return new URL(req.url).origin;

  const proto = h.get("x-forwarded-proto")
    ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * A donde vuelve el proveedor.
 *
 * Tiene que ser EXACTAMENTE la misma cadena en el dialogo y en el canje del
 * codigo, y estar registrada en la consola del proveedor. Es el fallo mas
 * comun de estos flujos y el error que devuelven no lo nombra: por eso se
 * construye en un solo sitio y las dos rutas lo piden aqui.
 */
export function redirectUri(p: Proveedor, origen: string): string {
  return `${origen}/api/auth/oauth/${p}/callback`;
}

export function urlDelDialogo(p: Proveedor, origen: string, state: string,
                              nonce: string): string {
  const id = clientId(p);
  if (!id) throw new Error(`Entrar con ${p} no esta configurado.`);

  if (p === "google") {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", id);
    url.searchParams.set("redirect_uri", redirectUri(p, origen));
    url.searchParams.set("response_type", "code");
    // Solo lo que hace falta para saber quien es. Pedir mas obligaria a la app
    // a pasar la revision de Google y a explicar para que.
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    url.searchParams.set("nonce", nonce);
    return url.toString();
  }

  const url = new URL("https://appleid.apple.com/auth/authorize");
  url.searchParams.set("client_id", id);
  url.searchParams.set("redirect_uri", redirectUri(p, origen));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "name email");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  // Apple EXIGE form_post cuando se piden name o email: si se deja el modo por
  // defecto, devuelve el codigo sin el correo y no hay a quien buscar.
  url.searchParams.set("response_mode", "form_post");
  return url.toString();
}

/**
 * Donde viaja el reto del segundo paso cuando se entra con Google o Apple.
 *
 * Esa vuelta no pasa por el formulario, asi que el reto no puede ir en el
 * estado: se deja en una cookie de cinco minutos -lo que vive el reto- y la
 * pantalla de entrar lo recoge. httpOnly, como la sesion: el navegador no
 * tiene por que leerlo.
 */
export const RETO_COOKIE = "second_factor_challenge";
