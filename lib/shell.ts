/**
 * Que barra lateral corresponde a cada ruta.
 *
 * El rail (64 px) es de toda la aplicacion. El sidebar de ~220 px no: es de
 * Chats (canales, plantillas) o de Ajustes. En Inicio, Asistente, Publicaciones,
 * Productos, Analitica o Conocimiento no pinta nada y solo quita sitio al tablero.
 *
 * Conectar canales vive junto a la bandeja: configurar WhatsApp sin saltar al
 * menu de Ajustes. Por eso /ajustes/cuentas cuenta como bandeja, no como ajustes.
 */
export function esCuentas(pathname: string) {
  return (
    pathname.startsWith("/ajustes/cuentas") ||
    // Lo que la bandeja hace sola es una pestana de sus ajustes.
    pathname.startsWith("/ajustes/conversaciones") ||
    pathname.startsWith("/integracion")
  );
}

/** Las pantallas de "Canales", que en el menu principal tienen fila propia. */
export function esCanales(pathname: string) {
  return pathname.startsWith("/ajustes/cuentas") || pathname.startsWith("/integracion");
}

export function esBandeja(pathname: string) {
  return (
    pathname.startsWith("/inbox") ||
    pathname.startsWith("/plantillas") ||
    pathname.startsWith("/agentes") ||
    pathname.startsWith("/notas") ||
    pathname.startsWith("/seguimiento") ||
    pathname.startsWith("/pqrs") ||
    pathname.startsWith("/vacantes") ||
    esCuentas(pathname)
  );
}

export function esAjustes(pathname: string) {
  if (esCuentas(pathname)) return false;
  return pathname.startsWith("/ajustes");
}

/** Panel de catalogo y comercio: sidebar propio, no el de Chats ni Ajustes. */
export function esAdmin(pathname: string) {
  return pathname.startsWith("/admin");
}


export function muestraSidebar(pathname: string) {
  // La bandeja, sus canales y las plantillas van sin segunda columna, como en
  // la app; solo Ajustes la conserva.
  // Complementos es una seccion del menu principal, como en la app.
  return esAjustes(pathname) && !pathname.startsWith("/ajustes/complementos");
}
