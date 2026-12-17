import { FcGoogle } from "react-icons/fc";
import { SiClaude, SiGoogle, SiOpenai } from "react-icons/si";

import type { SiteModel } from "@/types";

/**
 * El modelo con el icono que le ponia Nextly (lib/models + project-form).
 * Las llaves son las mismas que en Nextly (ModelosDeSitios en el backend).
 * `isPro` no existe aqui: lo que se deshabilita es lo que el servidor no tiene
 * configurado (`available`).
 */
export interface ModeloConIcono {
  name: string;
  label: string;
  description: string;
  available: boolean;
  icon: React.ReactNode;
}

/** Nextly usa FcGoogle en la portada y SiGoogle en el chat. */
export function conIconos(models: SiteModel[], google: "portada" | "chat"): ModeloConIcono[] {
  return models.map((model) => ({
    name: model.key,
    label: model.label,
    description: model.description,
    available: model.available,
    icon:
      model.key === "codex" || model.key === "gpt4o-mini" || model.key === "gpt5-mini"
        ? <SiOpenai />
        : model.key === "gemini"
          ? google === "portada" ? <FcGoogle /> : <SiGoogle />
          : model.key === "claude-haiku" || model.key === "claude-sonnet"
            ? <SiClaude />
            : null,
  }));
}

/** El modelo por defecto de Nextly. */
export const DEFAULT_MODEL = "claude-haiku";
