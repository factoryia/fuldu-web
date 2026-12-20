/**
 * Que rutas se sirven sin sesion, igual con ella que sin ella.
 *
 * Es la decision que toma el proxy antes de mandar a nadie a /login. Vive
 * aqui, como funcion pura, para poder probarla sin levantar Next: el proxy
 * solo la llama.
 *
 * Son distintas de las rutas de acceso (/login, /registro...): aquellas
 * rebotan al panel cuando ya hay sesion, y estas no. Quien ha entrado tambien
 * tiene derecho a leer la politica de privacidad o a mirar una tienda sin que
 * se lo lleven a la bandeja.
 *
 * La raiz se compara por igualdad y no con startsWith, que la haria coincidir
 * con todas las rutas del sitio.
 */

// /meta/callback es la ventana emergente donde aterriza el dialogo de Meta.
// Va abierta porque Meta redirige el navegador ahi sin nuestras cookies de
// sesion en algunos casos, y lo unico que hace es reenviar el codigo a la
// pestana que la abrio. El codigo no sirve de nada sin el secreto de la app,
// que vive en el servidor.
//
// /.well-known lo leen maquinas de fuera para comprobar que el dominio es
// nuestro: Apple lo pide antes de dejar usar "Entrar con Apple". Sin abrirlo,
// el proxy le devuelve una redireccion a /login y la verificacion falla
// diciendo unicamente que el fichero "no se encontro" —que es mentira y manda
// a buscar por el sitio equivocado—.
//
// /api/auth/oauth es el ida y vuelta de entrar con Google o con Apple, y tiene
// que estar abierto por definicion: quien lo recorre todavia NO tiene sesion,
// que es justo lo que va a buscar. Sin esto, el proxy mandaba las dos rutas a
// /login antes de que llegaran a ejecutarse, y como al redirigir se pierden
// los parametros, la pantalla volvia a salir limpia —sin error, sin aviso, sin
// nada—: identica a no haber pulsado el boton. Los dos proveedores estaban
// rotos por esto y el sintoma no apuntaba a ningun sitio.
//
// Va en OPEN y no en PUBLIC a proposito: las rutas PUBLIC rebotan a / cuando
// ya hay sesion, y eso romperia a quien pulse "Entrar con Google" teniendo una
// sesion vieja abierta.
//
// /t/<slug> es la tienda publica: la abre un comprador sin cuenta, que llega
// desde un enlace del negocio o desde el sitio que armo la IA. Sin esto, el
// proxy lo mandaba a /login y el que queria comprar se encontraba con la
// pantalla de entrar al panel. Va con la barra final para no tragarse
// /terminos ni cualquier otra ruta que empiece por "t".
const OPEN_PATHS = [
  "/privacidad",
  "/terminos",
  "/eliminacion-de-datos",
  "/meta/callback",
  "/.well-known",
  "/api/auth/oauth",
  "/t/",
];

/**
 * El sitio de Mezzi.ai (v4, 22 oct 2026): nueve paginas HTML y sus assets en
 * public/, tal cual las entrego el equipo. Se sirven en la raiz porque sus
 * enlaces son relativos ("soluciones.html", "assets/styles.css"). Sin esto,
 * el proxy mandaba a /login a quien abria cualquiera de ellas.
 */
export const PAGINAS_DEL_SITIO = [
  "/index.html",
  "/soluciones.html",
  "/industrias.html",
  "/nosotros.html",
  "/casos.html",
  "/contacto.html",
  "/restaurantes.html",
  "/retail.html",
  "/ecommerce.html",
];

export function esRutaAbierta(pathname: string, env: string | undefined = process.env.NODE_ENV) {
  return (
    pathname === "/" ||
    PAGINAS_DEL_SITIO.includes(pathname) ||
    pathname.startsWith("/assets/") ||
    // Los estilos de la portada de fuldu (public/fuldu/).
    pathname.startsWith("/fuldu/") ||
    OPEN_PATHS.some((p) => pathname.startsWith(p)) ||
    // Demos de desarrollo con datos de prueba (app/dev); en produccion ni existen.
    (env !== "production" && pathname.startsWith("/dev/"))
  );
}
