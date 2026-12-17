/**
 * Preferencia de sonido de la bandeja.
 *
 * Vive en localStorage a proposito: es de ESTE navegador, no del negocio. Un
 * asesor puede querer silencio en el portatil de la oficina y sonido en el
 * de casa, sin afectar a los demas.
 */

const KEY = "mezzi.inbox.sound";

/** true = suena; false = silenciado. Por defecto suena, como WhatsApp. */
export function sonidoActivo(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function ponerSonido(activo: boolean) {
  try {
    localStorage.setItem(KEY, activo ? "on" : "off");
  } catch {
    /* modo privado / cuota: el toggle sigue en memoria hasta recargar */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(INBOX_SONIDO, { detail: { activo } }));
  }
}

export const INBOX_SONIDO = "mezzi:inbox-sonido";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  return ctx;
}

/**
 * Despierta el AudioContext tras un clic del usuario.
 *
 * Los navegadores bloquean el audio hasta que hay una gestion: sin esto, el
 * primer mensaje nuevo tras abrir la pestana no sonaria nunca.
 */
export function desbloquearSonido() {
  const c = audio();
  if (c && c.state === "suspended") void c.resume();
}

/**
 * Pitido corto de "mensaje nuevo". Sin archivo: un tono sintetizado basta y
 * no hay que versionar un mp3.
 */
export function sonarMensajeNuevo() {
  if (!sonidoActivo()) return;
  const c = audio();
  if (!c) return;

  const tocar = () => {
    const ahora = c.currentTime;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, ahora);
    gain.gain.exponentialRampToValueAtTime(0.18, ahora + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.28);
    gain.connect(c.destination);

    const o1 = c.createOscillator();
    o1.type = "sine";
    o1.frequency.setValueAtTime(880, ahora);
    o1.connect(gain);
    o1.start(ahora);
    o1.stop(ahora + 0.28);

    const o2 = c.createOscillator();
    o2.type = "sine";
    o2.frequency.setValueAtTime(1174.7, ahora + 0.08);
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.0001, ahora + 0.08);
    g2.gain.exponentialRampToValueAtTime(0.14, ahora + 0.1);
    g2.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.38);
    o2.connect(g2);
    g2.connect(c.destination);
    o2.start(ahora + 0.08);
    o2.stop(ahora + 0.38);
  };

  if (c.state === "suspended") {
    void c.resume().then(tocar).catch(() => {});
  } else {
    tocar();
  }
}
