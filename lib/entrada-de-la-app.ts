/**
 * Entrar con Google o Apple desde la app del celular.
 *
 * La app usa la misma ida y vuelta de la web (los proveedores ya conocen esa
 * direccion de retorno). Lo unico distinto es el final: en vez de abrir sesion
 * en el navegador, se le devuelve a la app el codigo del proveedor para que lo
 * canjee ella con el backend.
 *
 * La vuelta es a una direccion https de este dominio y no a un esquema propio
 * (fuldu://) a proposito: un esquema lo puede pedir cualquier app del telefono,
 * y se quedaria con el codigo. Esta solo la recibe la app que este dominio
 * declara como suya en /.well-known/apple-app-site-association.
 */

/** La app de iPhone, como la conoce Apple: equipo y paquete (la de TestFlight y la de pruebas). */
export const APPS_DE_APPLE = ["53SH2AJW4L.ai.fuldu.app", "24M923A98F.ai.fuldu.movil"];

export const RUTA_DE_VUELTA = "/app/entrar";

export function cookieDeApp(proveedor: string): string {
  return `oauth_app_${proveedor}`;
}

/** Lo que manda la app para reconocer su propia vuelta; cualquier otra cosa se ignora. */
export function estadoDeApp(valor: string | null): string | null {
  return valor && /^[A-Za-z0-9-]{16,64}$/.test(valor) ? valor : null;
}

export function vueltaALaApp(origen: string, datos: Record<string, string>): string {
  return `${origen}${RUTA_DE_VUELTA}?${new URLSearchParams(datos)}`;
}
