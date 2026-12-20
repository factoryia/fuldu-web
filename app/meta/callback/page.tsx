"use client";

import { useEffect } from "react";

/**
 * A donde Meta devuelve al dueno cuando termina el dialogo.
 *
 * Es una ventana emergente y no una pantalla de la aplicacion: lee el codigo,
 * se lo pasa a quien la abrio y se cierra sola. Por eso no lleva sesion ni
 * cabecera, y por eso vive fuera del grupo (app).
 *
 * El codigo NO se toca aqui: dura treinta segundos y se cambia por el token en
 * el servidor. Que pase por esta pagina es inevitable -Meta redirige a una URL,
 * no llama a nadie- pero no se guarda ni se manda a ningun sitio salvo a la
 * pestana que abrio el dialogo, y con el origen exacto, no con "*".
 */
export default function RetornoDeMeta() {
  useEffect(() => {
    const parametros = new URLSearchParams(window.location.search);
    const code = parametros.get("code");

    // Sin opener no hay a quien avisar: le paso al dueno una ventana que se
    // explica, en vez de una en blanco que se cierra sola.
    if (!window.opener) return;

    window.opener.postMessage({ mezzi: "meta_code", code }, window.location.origin);
    window.close();
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <p className="text-sm text-muted-foreground">
        Ya puedes cerrar esta ventana y volver a fuldu.
      </p>
    </main>
  );
}
