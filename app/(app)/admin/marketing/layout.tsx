import { notFound } from "next/navigation";

/**
 * /admin/marketing y sus cuatro subpaginas (campanas, descuentos, cupones,
 * automatizaciones) quedan fuera del panel (auditoria del 30 nov 2026).
 *
 * Eran una maqueta de septiembre de 2026: tablas con `rows={[]}` fijas en el
 * codigo, buscadores y filtros que no filtran nada, sin llamadas al backend,
 * sin permiso propio y sin datos del negocio. No hay endpoints, tablas ni
 * modulo detras. Un cliente que entraba veia "Sin cupones" como si la funcion
 * existiera y estuviera vacia.
 *
 * Se corta aqui, en el layout del segmento, para que la URL directa de
 * cualquiera de las cinco rutas responda 404 sin tocar las paginas: el
 * andamio (MarketingAdmin, AdminListScaffold) queda en el repo por si se
 * construye la seccion de verdad. Lo que si funciona vive en otro sitio y no
 * cambia: Campanas por anuncio (/campanas), envios con plantillas
 * (/plantillas) y Tienda > Promociones (/admin/promociones).
 *
 * Vale igual para todos los negocios: no habia nada que ninguno pudiera usar.
 */
export default function MarketingLayout(): never {
  notFound();
}
