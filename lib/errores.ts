/**
 * Que texto ensenar en una pantalla de error.
 *
 * <h3>Por que hace falta esto</h3>
 *
 * Next reemplaza el mensaje de un error lanzado en un Server Component por uno
 * generico en ingles y le cuelga un `digest`. Es a proposito: el mensaje real
 * puede llevar dentro una URL interna, una consulta o parte de una fila.
 *
 * La consecuencia es que ningun `error.message.includes("...")` funciona en
 * produccion. Los boundaries de esta app tenian varios -"contactar", "permiso",
 * "servidor"- y todos daban false siempre: en el navegador de un cliente la
 * rama que se pintaba era la otra, que ensenaba `error.message`, o sea el
 * parrafo en ingles de Next. Nadie lo vio porque en desarrollo si funciona.
 *
 * La senal fiable es el `digest`: si esta, el error viene del servidor y su
 * mensaje no sirve para ensenarlo.
 */
export function textoDeError(error: Error & { digest?: string }): string {
    if (esVersionVieja(error)) {
        return "mezzi se actualizó mientras tenías esta página abierta. Recarga la página "
            + "y vuelve a hacer el cambio.";
    }
    if (error.digest) {
        // La causa mas comun con diferencia es un corte de unos segundos
        // -un despliegue reiniciando el backend-, y de esa se sale con
        // Reintentar. Por eso se nombra primero.
        return "Puede ser un corte de unos segundos. Vuelve a intentarlo; "
            + "si sigue igual, cierra sesion y entra de nuevo.";
    }
    return error.message;
}

/** El identificador con el que buscar este error en los logs del servidor. */
export function referenciaDeError(error: Error & { digest?: string }): string | null {
    return error.digest ? error.digest.slice(0, 8) : null;
}

/**
 * La pagina abierta es de un despliegue anterior: el navegador llama a una
 * Server Action o a un trozo de JavaScript que el servidor nuevo ya no tiene
 * ("Server Action ... was not found on the server"). No es un fallo de la
 * pantalla y Reintentar no lo arregla: hay que recargar (QA Al Carbon, 10 nov
 * 2026, en el maestro de insumos justo despues de un despliegue).
 */
export function esVersionVieja(error: Error | null | undefined): boolean {
    if (!error) return false;
    const m = `${error.name ?? ""} ${error.message ?? ""}`;
    return /Server Action .* was not found on the server|Failed to find Server Action|failed-to-find-server-action|ChunkLoadError|Loading chunk [^ ]+ failed/i.test(m);
}

const CLAVE_RECARGA = "mezzi:recarga-por-version";

/**
 * Recarga la pagina una sola vez por version vieja. Si ya se recargo hace
 * menos de un minuto no lo repite (no entra en bucle) y devuelve false.
 */
export function recargarPorVersionVieja(ahora: number = Date.now()): boolean {
    try {
        const antes = Number(window.sessionStorage.getItem(CLAVE_RECARGA) ?? 0);
        if (ahora - antes < 60_000) return false;
        window.sessionStorage.setItem(CLAVE_RECARGA, String(ahora));
    } catch {
        // Sin sessionStorage (modo privado estricto): se recarga igual, una vez por pantalla.
    }
    window.location.reload();
    return true;
}
