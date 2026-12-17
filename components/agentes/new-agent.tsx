import { Plus } from "lucide-react";

import { ButtonLink } from "@/components/ui/button-link";

/**
 * A la pagina de alta.
 *
 * Antes abria un dialogo: el manual es lo mas largo que se escribe en mezzi y
 * en un dialogo se escribia a ciegas, con la lista de lo que el agente puede
 * hacer escondida detras de un paso previo.
 */
export function NewAgent() {
  return (
    <ButtonLink href="/agentes/nuevo">
      <Plus aria-hidden />
      Nuevo agente
    </ButtonLink>
  );
}
