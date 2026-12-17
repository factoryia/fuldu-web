"use client";

import { useEffect, useState } from "react";

/**
 * Lo que le queda a algo, contado en el navegador y en formato m:ss.
 *
 * <h3>Empieza en null a proposito</h3>
 *
 * El servidor y el navegador no tienen el mismo reloj, asi que una cifra
 * calculada en los dos sale distinta y React lo marca como diferencia de
 * hidratacion. Por eso no se calcula al pintar sino en el primer efecto, ya en
 * el cliente: mientras tanto quien llama pinta "cargando", que dura un
 * fotograma.
 *
 * <h3>Es informativo, no es la reja</h3>
 *
 * Cuando llega a cero no cierra nada. Quien decide es el backend, que rechaza la
 * siguiente peticion contra la fila de la sesion. Esta cifra existe para que el
 * vencimiento no llegue de sorpresa, no para provocarlo.
 *
 * Vive aparte porque lo usan dos pantallas —la banda de dentro del negocio y el
 * panel de "continuar" del tablero de soporte— y las dos tienen que contar el
 * mismo tiempo: dos copias serian dos relojes que algun dia discrepan.
 */
export function useCuentaAtras(expiresAt: string): string | null {
  const [restante, setRestante] = useState<string | null>(null);

  useEffect(() => {
    const fin = new Date(expiresAt).getTime();

    function tick() {
      setRestante(legible(fin - Date.now()));
    }

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  return restante;
}

/**
 * De milisegundos a "m:ss", y a "h:mm:ss" cuando pasa de la hora.
 *
 * Lo segundo hace falta desde que la sesion dura lo que dura la cita: con un
 * mantenimiento de dos horas, "125:30" es un numero que hay que dividir a mano
 * para saber si queda mucho o poco.
 */
function legible(ms: number): string {
  if (ms <= 0) return "0:00";

  const total = Math.floor(ms / 1000);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;

  const mm = String(minutos).padStart(2, "0");
  const ss = String(segundos).padStart(2, "0");
  return horas > 0 ? `${horas}:${mm}:${ss}` : `${minutos}:${ss}`;
}
