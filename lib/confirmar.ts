/**
 * Preguntar antes de algo que no se deshace, con el modal del panel y no con el
 * confirm() del navegador.
 *
 * El confirm() del navegador dice siempre "Aceptar", sale con el dominio arriba
 * y congela la pagina. Aqui el boton dice lo que va a pasar ("Borrar etiqueta")
 * y lo peligroso se ve peligroso.
 *
 *   if (!(await confirmar({ titulo: "¿Borrar?", accion: "Borrar", peligro: true }))) return;
 */
export type Pregunta = {
  titulo: string;
  /** Que pasa si dice que si: que se pierde, que se conserva, a quien se avisa. */
  detalle?: string;
  /** El verbo del boton. Nunca "Aceptar": se tiene que entender sin leer el resto. */
  accion: string;
  cancelar?: string;
  /** No se puede deshacer, o afecta a un cliente: boton rojo y el foco en cancelar. */
  peligro?: boolean;
};

export type PreguntaAbierta = Pregunta & { responder: (si: boolean) => void };

type Oyente = (pregunta: PreguntaAbierta | null) => void;

let oyente: Oyente | null = null;
let abierta: PreguntaAbierta | null = null;

export function confirmar(pregunta: Pregunta): Promise<boolean> {
  // Sin el modal montado no se puede dar por dicho que si: pregunta el navegador.
  if (!oyente) {
    return Promise.resolve(window.confirm([pregunta.titulo, pregunta.detalle].filter(Boolean).join(" ")));
  }
  // Una pregunta a la vez: la que quedo sin contestar cuenta como un no.
  abierta?.responder(false);
  return new Promise((resolve) => {
    const nueva: PreguntaAbierta = {
      ...pregunta,
      responder: (si) => {
        if (abierta !== nueva) return;
        abierta = null;
        oyente?.(null);
        resolve(si);
      },
    };
    abierta = nueva;
    oyente?.(nueva);
  });
}

export function escucharPreguntas(o: Oyente) {
  oyente = o;
  return () => {
    if (oyente !== o) return;
    abierta?.responder(false);
    oyente = null;
  };
}
