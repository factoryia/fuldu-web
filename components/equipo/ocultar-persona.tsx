"use client";

import { useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";

import { ocultarDelEquipoAction } from "@/lib/actions/equipo-ocultos";
import { Button } from "@/components/ui/button";

export function OcultarPersona({ userId, oculto }: { userId: string; oculto: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="sm"
      loading={pending}
      onClick={() => startTransition(() => ocultarDelEquipoAction(userId, !oculto))}
    >
      {!pending && (oculto ? <Eye aria-hidden /> : <EyeOff aria-hidden />)}
      {oculto ? "Volver a mostrar" : "Quitar de mi vista"}
    </Button>
  );
}
