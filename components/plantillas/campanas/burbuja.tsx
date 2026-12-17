import { ExternalLink, Phone, Reply } from "lucide-react";

import type { CampaignTemplateDetail } from "@/types";

/**
 * Como le llega la plantilla al cliente: cabecera, cuerpo con las variables
 * puestas, pie y botones. Solo pinta: el texto lo arma el servidor (o, mientras
 * se escribe, la vista previa local con un nombre de ejemplo).
 */
export function BurbujaDePlantilla({
  cuerpo,
  plantilla,
}: {
  cuerpo: string;
  plantilla?: Pick<CampaignTemplateDetail, "header" | "footer" | "buttons"> | null;
}) {
  const cabecera = plantilla?.header?.format === "TEXT" ? plantilla.header.text : null;
  const botones = plantilla?.buttons ?? [];
  return (
    <div className="flex justify-end">
      <div className="w-full max-w-[85%] sm:max-w-sm">
        <div className="rounded-2xl bg-chat-out px-3.5 py-2.5 text-[13px] leading-relaxed text-chat-out-foreground">
          {cabecera && <p className="mb-1 font-semibold">{cabecera}</p>}
          <p className="whitespace-pre-wrap break-words">{cuerpo}</p>
          {plantilla?.footer && <p className="mt-1.5 text-[11px] opacity-70">{plantilla.footer}</p>}
        </div>
        {botones.length > 0 && (
          <ul className="mt-1 space-y-1" aria-label="Botones de la plantilla">
            {botones.map((b, i) => (
              <li
                key={i}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-chat-out/70 px-3 py-1.5 text-xs font-medium text-chat-out-foreground"
              >
                {b.type === "URL" ? (
                  <ExternalLink className="size-3.5" aria-hidden />
                ) : b.type === "PHONE_NUMBER" ? (
                  <Phone className="size-3.5" aria-hidden />
                ) : (
                  <Reply className="size-3.5" aria-hidden />
                )}
                {b.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
