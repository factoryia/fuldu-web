import type { NotificationType } from "@/types";

/**
 * Como se pinta cada aviso.
 *
 * <b>Aqui no hay textos.</b> El titulo y el cuerpo vienen redactados del
 * backend, que es donde se guardaron: armarlos en la pantalla haria que un aviso
 * de hace un mes se releyera con las palabras de hoy. Lo unico que se decide
 * aqui es el color, que no es contenido.
 */

export type Tono = "neutral" | "success" | "warning" | "danger";

/**
 * El color del punto de la fila.
 *
 * Agendado en ambar y no en verde: no es un logro, es algo que le va a pasar al
 * cliente y para lo que puede querer estar. Cancelado en neutro porque su aviso
 * ya explica que la solicitud sigue viva; en rojo se leeria como si se hubiera
 * perdido algo.
 */
export const AVISO_TONO: Record<NotificationType, Tono> = {
  SOPORTE_AGENDADO: "warning",
  SOPORTE_REPROGRAMADO: "warning",
  SOPORTE_CANCELADO: "neutral",
  SOPORTE_FINALIZADO: "success",
  SOPORTE_ENTRO_AL_NEGOCIO: "danger",
  SOPORTE_PIDE_LOS_CHATS: "danger",
  SOPORTE_REPORTE_LISTO: "success",
  IA_CUPO_CERCA: "warning",
  IA_CUPO_AGOTADO: "danger",
  CITA_AGENDADA: "success",
  CITA_REPROGRAMADA: "warning",
  CITA_SOLICITADA: "warning",
  VENTANA_WHATSAPP_POR_CERRAR: "warning",
  VENTANA_WHATSAPP_CERRADA: "danger",
  PEDIDO_NUEVO: "neutral",
  PEDIDO_PAGADO: "success",
  ASESORIA_SOLICITADA: "warning",
  STOCK_POR_CONFIRMAR: "warning",
  PROFESIOGRAMA_ESCALADO: "warning",
  DESCONOCIDA: "neutral",
};

/** El grupo al que pertenece, para la etiqueta de la fila. */
export const AVISO_ORIGEN: Record<NotificationType, string> = {
  SOPORTE_AGENDADO: "Soporte tecnico",
  SOPORTE_REPROGRAMADO: "Soporte tecnico",
  SOPORTE_CANCELADO: "Soporte tecnico",
  SOPORTE_FINALIZADO: "Soporte tecnico",
  SOPORTE_ENTRO_AL_NEGOCIO: "Soporte tecnico",
  SOPORTE_PIDE_LOS_CHATS: "Soporte tecnico",
  SOPORTE_REPORTE_LISTO: "Soporte tecnico",
  IA_CUPO_CERCA: "Cupo de IA",
  IA_CUPO_AGOTADO: "Cupo de IA",
  CITA_AGENDADA: "Agenda",
  CITA_REPROGRAMADA: "Agenda",
  CITA_SOLICITADA: "Agenda",
  VENTANA_WHATSAPP_POR_CERRAR: "WhatsApp",
  VENTANA_WHATSAPP_CERRADA: "WhatsApp",
  PEDIDO_NUEVO: "Pedidos",
  PEDIDO_PAGADO: "Pedidos",
  ASESORIA_SOLICITADA: "Bandeja",
  STOCK_POR_CONFIRMAR: "Bandeja",
  PROFESIOGRAMA_ESCALADO: "Profesiogramas",
  DESCONOCIDA: "Notificaciones",
};
