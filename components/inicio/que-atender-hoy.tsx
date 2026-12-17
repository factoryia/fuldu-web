import { Atencion } from "./atencion";
import type { QueAtender } from "./que-atender";

/** "los chats, los pedidos y las PQRS". */
export function enLista(cosas: string[]): string {
  if (cosas.length <= 1) return cosas.join("");
  return `${cosas.slice(0, -1).join(", ")} y ${cosas.at(-1)}`;
}

/**
 * La primera pieza del inicio: que hay que atender hoy, o que no hay nada.
 *
 * "Todo en orden" solo se dice sobre lo que se reviso. Si una fuente no
 * respondio se avisa aparte, y si no respondio ninguna no se afirma nada.
 */
export function QueAtenderHoy({ datos }: { datos: QueAtender }) {
  const { avisos, revisado, sinRevisar } = datos;
  const nadaRevisado = avisos.length === 0 && revisado.length === 0;
  return (
    <div className="space-y-2">
      {!nadaRevisado && (
        <Atencion avisos={avisos} vacio={`Revisamos ${enLista(revisado)}: no hay nada pendiente.`} />
      )}
      {sinRevisar.length > 0 && (
        <p className="text-xs text-muted-foreground">
          No pudimos revisar {enLista(sinRevisar)} en este momento.
        </p>
      )}
    </div>
  );
}
