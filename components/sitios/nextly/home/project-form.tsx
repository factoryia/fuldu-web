"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import TextareaAutosize from "react-textarea-autosize";
import { toast } from "sonner";
import { useRef, useState } from "react";
import { Loader2Icon, UploadIcon } from "lucide-react";
import { leerZipDelSitio } from "@/lib/sitios-zip";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { Form, FormField } from "@/components/sitios/nextly/ui/form";
import { useFuenteSitios } from "@/components/sitios/nextly/fuente";
import { conIconos, DEFAULT_MODEL } from "@/components/sitios/nextly/modelos";
import { AvisoDelPrompt, ModelSelector, PromptCard, SendButton } from "@/components/sitios/nextly/prompt-box";
import { MAXIMO_PROMPT, modeloInicial } from "@/lib/sitios";
import type { SiteModel, SiteUsage } from "@/types";

// Ideas para arrancar (PROJECT_TEMPLATES de Nextly): tocarlas llena el cuadro, no envian.
const SUGERENCIAS = [
  {
    title: "Landing para restaurante",
    prompt:
      "Una landing para mi restaurante: portada con foto, el menú por categorías con precios, horario, ubicación y un botón para reservar por WhatsApp.",
  },
  {
    title: "Tienda de ropa",
    prompt:
      "Una tienda de ropa con catálogo en cuadrícula, filtros por talla y color, carrito y botón para pedir por WhatsApp.",
  },
  {
    title: "Portafolio",
    prompt:
      "Un portafolio personal con presentación, proyectos destacados en tarjetas, servicios y un formulario de contacto.",
  },
  {
    title: "Página de servicios",
    prompt:
      "Una página para mi negocio de servicios: qué hacemos, precios en tarjetas, testimonios de clientes y un formulario de contacto.",
  },
] as const;

// El tope es el del backend (MAXIMO_PROMPT).
const formSchema = z.object({
  value: z
    .string()
    .trim()
    .min(1, { message: "El mensaje no puede estar vacío" })
    .max(MAXIMO_PROMPT, { message: `El mensaje no puede pasar de ${MAXIMO_PROMPT} caracteres` }),
});

interface Props {
  businessId: string;
  models: SiteModel[];
  usage: SiteUsage | null;
  /** Sin MANAGE_SETTINGS se ve el cuadro pero no se puede crear. */
  puedeEditar?: boolean;
}

export const ProjectForm = ({ businessId, models: modelos, usage, puedeEditar = true }: Props) => {
  const router = useRouter();
  const fuente = useFuenteSitios();
  const entradaZip = useRef<HTMLInputElement>(null);
  const [subiendoZip, setSubiendoZip] = useState(false);

  // Un sitio ya hecho (el codigo en un .zip): se crea sin IA y sin gastar creditos.
  const subirZip = async (archivo: File) => {
    const crear = fuente.crearDesdeZip;
    if (!crear) return;
    setSubiendoZip(true);
    try {
      const zip = await leerZipDelSitio(archivo);
      const nombre = archivo.name.replace(/\.zip$/i, "").replace(/[-_]+/g, " ").trim() || undefined;
      const r = await crear(businessId, { title: nombre, files: zip.files, binaryFiles: zip.binaryFiles });
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      toast.success("Sitio subido. Abriendo la vista previa…");
      router.push(`/admin/sitios/${r.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo leer el .zip.");
    } finally {
      setSubiendoZip(false);
    }
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { value: "" },
    mode: "onChange",
  });

  const [isPending, setIsPending] = useState(false);
  const sinCreditos = usage != null && usage.remaining <= 0;

  const models = conIconos(modelos, "portada");
  const [selectedModel, setSelectedModel] = useState(() => {
    const inicial = modeloInicial(modelos, DEFAULT_MODEL);
    return models.find((m) => m.name === inicial) ?? null;
  });

  const isButtonDisabled =
    isPending || !form.formState.isValid || !puedeEditar || sinCreditos || selectedModel == null;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (isButtonDisabled || !selectedModel) return;
    setIsPending(true);
    const r = await fuente.crearProyecto(businessId, values.value, selectedModel.name);
    if (r.ok) {
      router.push(`/admin/sitios/${r.id}`);
      return;
    }
    // 402 (sin creditos) y el resto llegan ya redactados (lib/sitios).
    toast.error(r.message);
    setIsPending(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
        <PromptCard>
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <TextareaAutosize
                {...field}
                aria-label="Describe tu sitio"
                disabled={isPending || !puedeEditar}
                minRows={3}
                maxRows={12}
                placeholder={
                  puedeEditar
                    ? "Pide a la IA que cree un sitio para tu negocio..."
                    : "Solo quien administra el negocio puede crear sitios."
                }
                className="block w-full resize-none bg-transparent px-4 pt-4 pb-2 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    form.handleSubmit(onSubmit)(e);
                  }
                }}
              />
            )}
          />

          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <ModelSelector
              models={models}
              value={selectedModel}
              onChange={setSelectedModel}
              disabled={!puedeEditar}
            />
            <SendButton label="Crear sitio" disabled={isButtonDisabled} pending={isPending} />
          </div>
        </PromptCard>
        <AvisoDelPrompt texto={form.watch("value")} />

        {puedeEditar && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SUGERENCIAS.map((s) => (
              <button
                key={s.title}
                type="button"
                disabled={isPending}
                onClick={() => form.setValue("value", s.prompt, { shouldValidate: true, shouldDirty: true })}
                className="rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
              >
                {s.title}
              </button>
            ))}
          </div>
        )}

        {puedeEditar && fuente.crearDesdeZip && (
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => entradaZip.current?.click()}
              disabled={subiendoZip || isPending}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
            >
              {subiendoZip ? <Loader2Icon className="size-3.5 animate-spin" aria-hidden /> : <UploadIcon className="size-3.5" aria-hidden />}
              ¿Ya tienes el código? Subir sitio (.zip), sin gastar créditos
            </button>
            <input
              ref={entradaZip}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              aria-label="Archivo .zip del sitio nuevo"
              onChange={(e) => {
                const archivo = e.target.files?.[0];
                e.target.value = "";
                if (archivo) void subirZip(archivo);
              }}
            />
          </div>
        )}
      </form>
    </Form>
  );
};

export default ProjectForm;
