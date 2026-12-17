"use client";

import { useCallback, useState } from "react";

import { ConnectMetaForm } from "@/components/plantillas/connect-meta-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

/**
 * Cambiar la cuenta de WhatsApp Business de las plantillas (Pachamama, 1 nov
 * 2026: las plantillas estaban en una cuenta y el numero, en otra).
 *
 * Una plantilla solo se puede enviar desde un numero de su misma cuenta, asi
 * que si la cuenta conectada aqui no es la del numero que escribe, ninguna
 * campana sale. Hasta hoy solo se podia conectar la primera vez.
 */
export function CambiarCuenta({ businessId, wabaId }: { businessId: string; wabaId: string }) {
  const [abierto, setAbierto] = useState(false);
  const cerrar = useCallback(() => setAbierto(false), []);

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setAbierto(true)}>
        Cambiar cuenta
      </Button>
      {abierto && (
        <Dialog
          title="Cambiar la cuenta de WhatsApp Business"
          description={`Hoy se usa la cuenta ${wabaId}. Al cambiarla, las plantillas que ves aquí y con las que se hacen las campañas pasan a ser las de la cuenta nueva; las de la anterior dejan de verse (siguen en Meta).`}
          onClose={cerrar}
          size="lg"
        >
          <div className="w-full">
            <ConnectMetaForm businessId={businessId} onConectada={cerrar} />
          </div>
        </Dialog>
      )}
    </>
  );
}
