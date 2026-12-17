"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { connectSocialAction } from "@/lib/actions/social";
import {
  abrirDialogoDeMeta,
  DialogoCerrado,
  VentanaBloqueada,
} from "@/lib/facebook-sdk";
import type { SocialChannel, SocialSetup } from "@/types";

/**
 * Conectar Instagram y Messenger con el dialogo de Facebook Login.
 *
 * El dialogo se abre a mano, sin el SDK: ver {@link abrirDialogoDeMeta}. La
 * llamada va dentro del clic y sin await delante, o el navegador bloquea la
 * ventana.
 *
 * Aqui no hay postMessage de Meta que escuchar: el dialogo devuelve un codigo
 * y ya esta — las paginas se preguntan despues, en el servidor, con el token
 * que sale de ese codigo.
 */
export function SocialSignupButton({
  businessId,
  setup,
  enfoque = "facebook",
  onConnected,
}: {
  businessId: string;
  setup: SocialSetup;
  /** Desde que pantalla se abre: cambia el texto, no el dialogo de Meta. */
  enfoque?: "instagram" | "facebook";
  onConnected?: (channels: SocialChannel[]) => void;
}) {
  const [conectando, setConectando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conectados, setConectados] = useState<SocialChannel[] | null>(null);

  function conectar() {
    setError(null);
    setConectados(null);

    // Sin await antes: la ventana tiene que abrirse dentro del clic.
    const dialogo = abrirDialogoDeMeta({
      appId: setup.appId,
      apiVersion: setup.apiVersion,
      configId: setup.configId,
    });

    void (async () => {
      let code: string;
      try {
        code = await dialogo;
      } catch (e) {
        if (e instanceof VentanaBloqueada) {
          setError(
            "Tu navegador bloqueo la ventana de Meta. Permite las ventanas emergentes " +
              "para este sitio y vuelve a intentarlo.",
          );
        } else if (e instanceof DialogoCerrado) {
          setError("Cerraste la ventana antes de terminar. Puedes intentarlo de nuevo.");
        } else {
          setError(e instanceof Error ? e.message : "No se pudo abrir el dialogo de Meta.");
        }
        return;
      }

      setConectando(true);
      try {
        const r = await connectSocialAction(businessId, code);
        if (r.error) setError(r.error);
        else {
          setConectados(r.channels ?? []);
          onConnected?.(r.channels ?? []);
        }
      } finally {
        setConectando(false);
      }
    })();
  }

  if (!setup.ready) {
    return (
      <Alert variant="info">
        Falta configurar la app de Meta para paginas en el servidor. Sin ella no se puede
        conectar Instagram ni Messenger.
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="error">{error}</Alert>}

      {conectados !== null && (
        <Alert variant="success">
          {mensajeDeAlta(conectados, enfoque)}
        </Alert>
      )}

      <Button type="button" onClick={conectar} disabled={conectando}>
        {conectando && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
        {conectando ? "Conectando..." : "Continuar con Meta"}
      </Button>
    </div>
  );
}

function mensajeDeAlta(conectados: SocialChannel[], enfoque: "instagram" | "facebook"): string {
  if (conectados.length === 0) return "No quedo ninguna cuenta conectada.";

  const hayInstagram = conectados.some((c) => c.provider === "INSTAGRAM");
  const hayMessenger = conectados.some((c) => c.provider === "FACEBOOK");
  const nombres = [...new Set(conectados.map((c) => c.name ?? c.accountRef))];
  const quien = nombres.join(", ");

  if (enfoque === "instagram" && !hayInstagram) {
    return hayMessenger
      ? `Quedo Messenger de ${quien}. Esa pagina no tiene Instagram profesional enlazado.`
      : "No quedo Instagram conectado.";
  }
  if (enfoque === "facebook" && !hayMessenger) {
    return hayInstagram
      ? `Quedo Instagram de ${quien}. Messenger no llego: vuelve a marcar la pagina en el dialogo.`
      : "No quedo Messenger conectado.";
  }

  const partes: string[] = [];
  if (hayInstagram) partes.push("Instagram");
  if (hayMessenger) partes.push("Messenger");
  return `Conectado ${partes.join(" y ")} de ${quien}.`;
}


