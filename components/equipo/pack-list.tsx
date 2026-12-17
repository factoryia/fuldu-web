"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";

import { deletePackAction } from "@/lib/actions/team";
import { permisosVigentes } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { PackForm } from "./pack-form";
import type { PackPermissions, PermissionPack } from "@/types";

/** Cuenta solo los que valen hoy: los de un modulo apagado se guardan, pero no dan nada. */
function resumen(vigentes: number) {
  if (vigentes === 0) return "Solo bandeja";
  return `${vigentes} ${vigentes === 1 ? "permiso" : "permisos"}`;
}

export function PackList({
  businessId,
  packs,
  disponibles = null,
  puedeCrear = true,
  puedeEditar = true,
  puedeBorrar = true,
  limite = null,
}: {
  businessId: string;
  packs: PermissionPack[];
  /** Lo que un paquete puede dar en este negocio, segun sus modulos encendidos. */
  disponibles?: PackPermissions | null;
  /** POST, PUT y DELETE de PAQUETES (permisos v2). */
  puedeCrear?: boolean;
  puedeEditar?: boolean;
  puedeBorrar?: boolean;
  /** Los permisos de quien edita, si es un asesor: no puede dar otros. null = el dueno. */
  limite?: readonly string[] | null;
}) {
  const [editing, setEditing] = useState<PermissionPack | null | "new">(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function borrar(pack: PermissionPack) {
    if (pack.builtin) return;
    setError(null);
    startTransition(async () => {
      const result = await deletePackAction(businessId, pack.id);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">Paquetes de permiso</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Un paquete se aplica a varios asesores. El dueno no usa paquete: ya
            puede todo.
          </p>
        </div>
        {puedeCrear && (
          <Button variant="outline" onClick={() => setEditing("new")}>
            <Plus aria-hidden />
            Nuevo paquete
          </Button>
        )}
      </div>

      {error && <p className="mb-3 text-xs text-destructive">{error}</p>}

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {packs.map((pack) => (
          <li key={pack.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{pack.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {resumen(permisosVigentes(pack.permissions, disponibles).length)}
                {pack.builtin ? " · De fabrica" : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditing(pack)}>
                {puedeEditar ? "Editar" : "Ver"}
              </Button>
              {!pack.builtin && puedeBorrar && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => borrar(pack)}
                >
                  Borrar
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {editing !== null && (
        <PackForm
          businessId={businessId}
          pack={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          disponibles={disponibles}
          soloLectura={editing !== "new" && !puedeEditar}
          limite={limite}
        />
      )}
    </section>
  );
}
