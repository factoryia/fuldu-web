import { User } from "lucide-react";

import { LogoutButton } from "@/components/layout/logout-button";
import type { Session } from "@/types";

const ROLE_LABEL: Record<Session["role"], string> = {
  SUPER_ADMIN: "Super administrador",
  BUSINESS_OWNER: "Dueno de negocio",
  AGENT: "Agente",
};

/**
 * Quien eres y como salir, en la cabecera de movil.
 *
 * En escritorio esta cabecera no existe: alli el avatar del rail abre el
 * menu de cuenta (tema, ajustes, salir).
 */
export function UserMenu({ user }: { user: Session }) {
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium leading-tight">{user.name}</p>
        <p className="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</p>
      </div>

      <div
        className="flex size-8 items-center justify-center rounded-full border border-border bg-muted"
        title={user.email}
      >
        <User className="size-4 text-muted-foreground" aria-hidden />
      </div>

      <LogoutButton className="size-9 rounded-lg" />
    </div>
  );
}
