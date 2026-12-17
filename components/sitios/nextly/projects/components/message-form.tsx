"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import TextareaAutosize from "react-textarea-autosize";
import { toast } from "sonner";
import { useState } from "react";
import { z } from "zod";
import { Form, FormField } from "@/components/sitios/nextly/ui/form";
import { Usage } from "./usage";
import { useFuenteSitios } from "@/components/sitios/nextly/fuente";
import { conIconos, DEFAULT_MODEL } from "@/components/sitios/nextly/modelos";
import { AvisoDelPrompt, ModelSelector, PromptCard, SendButton } from "@/components/sitios/nextly/prompt-box";
import { MAXIMO_PROMPT, VERSION_EN_CURSO, modeloInicial, type BaseDelPedido } from "@/lib/sitios";
import type { SiteMessage, SiteModel, SiteUsage } from "@/types";

interface Props {
  businessId: string;
  projectId: string;
  models: SiteModel[];
  usage: SiteUsage | null;
  /** Hay una version generandose: el backend responderia 409. */
  generando: boolean;
  /** El modelo del ultimo pedido: se sigue con el mismo si esta disponible. */
  modeloPreferido?: string | null;
  /** Sin MANAGE_SETTINGS se ve el chat pero no se piden cambios. */
  puedeEditar?: boolean;
  /** La version desde la que sale el cambio: la que se esta viendo. Sin ella, el backend usa la ultima. */
  base?: BaseDelPedido | null;
  onEnviado: (message: SiteMessage) => void;
}

const formSchema = z.object({
  value: z
    .string()
    .trim()
    .min(1, { message: "El mensaje no puede estar vacío" })
    .max(MAXIMO_PROMPT, { message: `El mensaje no puede pasar de ${MAXIMO_PROMPT} caracteres` }),
});

/** Pedir un cambio (message-form de Nextly), acoplado abajo del chat. */
export const MessageForm = ({
  businessId,
  projectId,
  models: modelos,
  usage,
  generando,
  modeloPreferido,
  puedeEditar = true,
  base = null,
  onEnviado,
}: Props) => {
  const fuente = useFuenteSitios();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { value: "" },
    mode: "onChange",
  });

  const [isPending, setIsPending] = useState(false);
  const sinCreditos = usage != null && usage.remaining <= 0;

  const models = conIconos(modelos, "chat");
  const [selectedModel, setSelectedModel] = useState(() => {
    const inicial = modeloInicial(modelos, modeloPreferido ?? DEFAULT_MODEL);
    return models.find((m) => m.name === inicial) ?? null;
  });

  const isButtonDisabled =
    isPending || !form.formState.isValid || generando || sinCreditos || !puedeEditar || selectedModel == null;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (isButtonDisabled || !selectedModel) return;
    setIsPending(true);
    const r = await fuente.enviarMensaje(businessId, projectId, values.value, selectedModel.name, base?.id ?? null);
    setIsPending(false);
    if (r.ok) {
      form.reset();
      onEnviado(r.message);
    } else {
      // 402 (sin creditos) y 409 (version en curso) llegan ya redactados.
      toast.error(r.message);
    }
  };

  return (
    <Form {...form}>
      {usage && (
        <div className="mb-3 px-1">
          <Usage usage={usage} />
        </div>
      )}
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {base && puedeEditar && (
          <p className="mb-1.5 truncate px-1 text-xs text-muted-foreground" title={base.title}>
            Pides cambios sobre <span className="font-medium text-foreground">«{base.title}»</span>
            {!base.esLaUltima && " (una anterior)"}
            {base.puedeEstarIncompleta && " · puede estar incompleta"}
          </p>
        )}
        <PromptCard>
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <TextareaAutosize
                {...field}
                aria-label="Pide un cambio"
                disabled={isPending || !puedeEditar}
                minRows={2}
                maxRows={8}
                placeholder={
                  !puedeEditar
                    ? "Solo quien administra el negocio puede pedir cambios."
                    : generando
                      ? "Puedes ir escribiendo el siguiente cambio..."
                      : "Pide un cambio..."
                }
                className="block w-full resize-none bg-transparent px-3.5 pt-3 pb-1 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    form.handleSubmit(onSubmit)(e);
                  }
                }}
              />
            )}
          />

          <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5">
            <ModelSelector
              models={models}
              value={selectedModel}
              onChange={setSelectedModel}
              openUp
              disabled={!puedeEditar}
            />
            <SendButton
              label="Enviar"
              disabled={isButtonDisabled}
              pending={isPending}
              title={generando ? VERSION_EN_CURSO : undefined}
            />
          </div>
        </PromptCard>
        <AvisoDelPrompt texto={form.watch("value")} />
      </form>
    </Form>
  );
};

export default MessageForm;
