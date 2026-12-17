"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircleIcon,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  GlobeIcon,
  Loader2,
  MonitorIcon,
  RefreshCcwIcon,
  RocketIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "@/components/sitios/nextly/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/sitios/nextly/ui/tabs";
import { Button } from "@/components/sitios/nextly/ui/button";
import { Hint } from "@/components/sitios/nextly/hint";
import { FileExplorer } from "@/components/sitios/nextly/file-explorer";
import { useFuenteSitios } from "@/components/sitios/nextly/fuente";
import { MessagesContainer } from "../components/messages-container";
import { FragmentWeb, Estado } from "../components/fragment-web";
import { HistorialDeVersiones, type PestanaDelSitio } from "../components/historial-de-versiones";
import { ProjectHeader } from "../components/project-header";
import { PublicarPanel } from "../components/publicar-panel";
import { SONDEO_MS, estaGenerando, historialDeVersiones, modeloInicial } from "@/lib/sitios";
import { leerZipDelSitio } from "@/lib/sitios-zip";
import type { SiteFragmentRef as Fragment, SiteMessage, SiteModel, SiteProject, SiteUsage } from "@/types";

interface Props {
  businessId: string;
  project: SiteProject;
  messages: SiteMessage[];
  models: SiteModel[];
  usage: SiteUsage | null;
  /** PUT_SITIOS: pedir cambios gasta creditos del negocio. */
  puedeEditar: boolean;
  /** PUBLISH_SITIOS (permisos v2). */
  puedePublicar?: boolean;
  /** POST, PUT y DELETE de DOMINIOS. */
  puedeDominios?: { agregar: boolean; verificar: boolean; quitar: boolean };
}

type Archivos =
  | { estado: "cargando" }
  | { estado: "listo"; files: Record<string, string> }
  | { estado: "error"; message: string };

/**
 * La vista de un sitio (project-view de Nextly) con el aspecto de v0: el chat
 * a la izquierda con el cuadro de pedido abajo y, a la derecha, la version
 * elegida en vivo o su codigo, separados por un divisor que se arrastra.
 *
 * Pregunta por el chat cada 5 s mientras la pestana esta a la vista (en
 * Nextly, refetchInterval). Cuando llega una version nueva se abre sola.
 */
export const ProjectView = ({
  businessId,
  project: inicial,
  messages: mensajesIniciales,
  models,
  usage: usoInicial,
  puedeEditar,
  puedePublicar,
  puedeDominios,
}: Props) => {
  const fuente = useFuenteSitios();
  const projectId = inicial.id;
  const [project, setProject] = useState(inicial);
  const [messages, setMessages] = useState(mensajesIniciales);
  const [usage, setUsage] = useState(usoInicial);
  const [borrado, setBorrado] = useState(false);

  const [activeFragment, setActiveFragment] = useState<Fragment | null>(null);
  const handleSandboxUrlChange = useCallback((sandboxUrl: string) => {
    setActiveFragment((f) => (f && f.sandboxUrl !== sandboxUrl ? { ...f, sandboxUrl } : f));
  }, []);
  const [tabState, setTabState] = useState<PestanaDelSitio>("preview");
  const [copied, setCopied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [historialAbierto, setHistorialAbierto] = useState(false);

  const generando = estaGenerando(project, messages);
  const historial = useMemo(() => historialDeVersiones(messages), [messages]);

  // Desde el historial: lo mismo que tocar la tarjeta de la version en el chat.
  // Si ya es la que se ve no se reemplaza, para no perder la URL del sandbox
  // que FragmentWeb pudo haber revivido.
  const elegirVersion = (fragment: Fragment, pestana: PestanaDelSitio) => {
    if (activeFragment?.id !== fragment.id) setActiveFragment(fragment);
    setTabState(pestana);
    setHistorialAbierto(false);
  };

  // Al terminar un pedido se trae el uso real: si no dejo version, el credito
  // se devolvio (V258) y la barra lo muestra sin recargar la pagina.
  const generandoAntes = useRef(generando);
  useEffect(() => {
    if (generandoAntes.current && !generando) {
      fuente.cargarUso(businessId).then((r) => {
        if (r.ok) setUsage(r.usage);
      });
    }
    generandoAntes.current = generando;
  }, [generando, fuente, businessId]);

  // Sondeo del chat.
  const consultando = useRef(false);
  useEffect(() => {
    let vivo = true;
    const t = setInterval(async () => {
      if (consultando.current || document.visibilityState !== "visible") return;
      consultando.current = true;
      try {
        const r = await fuente.cargarProyecto(projectId);
        if (!vivo) return;
        if (r.ok) {
          setProject(r.project);
          setMessages(r.messages);
        } else if (r.status === 404) {
          setBorrado(true);
        }
        // Otros fallos (red, backend reiniciando): se reintenta en el siguiente turno.
      } finally {
        consultando.current = false;
      }
    }, SONDEO_MS);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, [fuente, projectId]);

  const onEnviado = (message: SiteMessage) => {
    setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    setProject((p) => ({ ...p, working: true }));
    // Se descuenta ya para que la barra no mienta; luego se trae el dato real.
    setUsage((u) => (u ? { ...u, used: u.used + 1, remaining: Math.max(0, u.remaining - 1) } : u));
    fuente.cargarUso(businessId).then((r) => {
      if (r.ok) setUsage(r.usage);
    });
  };

  // Desde la pestana Publicar: si la compilacion fallo, se le pide el arreglo a
  // la IA con el mismo modelo del ultimo pedido (gasta un credito, como cualquier pedido).
  const pedirALaIA = async (texto: string): Promise<boolean> => {
    const preferido = messages.findLast((m) => m.role === "USER")?.model ?? null;
    const modelo = modeloInicial(models, preferido);
    if (!modelo) {
      toast.error("No hay un modelo disponible para pedir el arreglo.");
      return false;
    }
    // La version que se publica es la que se esta viendo: el arreglo parte de ella.
    const r = await fuente.enviarMensaje(businessId, projectId, texto, modelo, activeFragment?.id ?? null);
    if (!r.ok) {
      toast.error(r.message);
      return false;
    }
    onEnviado(r.message);
    setTabState("preview");
    return true;
  };

  // Un sitio hecho fuera de la IA: se lee el .zip aqui y se sube como version (no gasta credito).
  const [subiendo, setSubiendo] = useState(false);
  const subirZip = async (archivo: File) => {
    const subir = fuente.subirVersion;
    if (!subir) return;
    setSubiendo(true);
    try {
      const zip = await leerZipDelSitio(archivo);
      const titulo = archivo.name.replace(/\.zip$/i, "").trim() || undefined;
      const r = await subir(businessId, projectId, { title: titulo, files: zip.files, binaryFiles: zip.binaryFiles });
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setMessages((prev) => (prev.some((m) => m.id === r.message.id) ? prev : [...prev, r.message]));
      setTabState("preview");
      toast.success(
        zip.omitidos.length > 0
          ? `Versión subida. Se dejaron fuera ${zip.omitidos.length} archivos: ${zip.omitidos.slice(0, 3).join(", ")}`
          : "Versión subida.",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo leer el .zip.");
    } finally {
      setSubiendo(false);
    }
  };

  const handleCopyUrl = async () => {
    if (activeFragment?.sandboxUrl) {
      try {
        await navigator.clipboard.writeText(activeFragment.sandboxUrl);
      } catch {
        /* sin permiso de portapapeles */
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (borrado) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-background">
        <Estado
          icon={<GlobeIcon className="size-5" aria-hidden />}
          title="Este sitio ya no existe"
          text="Lo borraron mientras lo tenías abierto."
        >
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/sitios">Volver a Sitios</Link>
          </Button>
        </Estado>
      </div>
    );
  }

  const sandboxUrl = activeFragment?.sandboxUrl ?? null;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background text-foreground">
      <ResizablePanelGroup direction="horizontal">
        {/* LEFT PANEL - Messages with docked input */}
        <ResizablePanel defaultSize={36} minSize={25} maxSize={60} className="flex min-h-0 flex-col">
          <ProjectHeader
            project={project}
            generando={generando}
            versiones={historial.length}
            onAbrirHistorial={() => setHistorialAbierto(true)}
            onSubirZip={puedeEditar && fuente.subirVersion ? subirZip : undefined}
            subiendo={subiendo}
          />
          <MessagesContainer
            businessId={businessId}
            projectId={projectId}
            messages={messages}
            generando={generando}
            models={models}
            usage={usage}
            puedeEditar={puedeEditar}
            activeFragment={activeFragment}
            setActiveFragment={setActiveFragment}
            onEnviado={onEnviado}
          />
        </ResizablePanel>

        <ResizableHandle className="w-px bg-border transition-colors hover:bg-ring data-[resize-handle-state=drag]:bg-ring" />

        {/* RIGHT PANEL - Preview/Code */}
        <ResizablePanel defaultSize={64} minSize={30} className="flex min-h-0 flex-col">
          <Tabs
            className="flex h-full flex-col gap-0"
            value={tabState}
            onValueChange={(value) => setTabState(value as PestanaDelSitio)}
          >
            {/* Toolbar */}
            <div className="flex h-12 shrink-0 items-center gap-2 border-b px-2">
              <TabsList className="h-8 shrink-0 rounded-md p-0.5">
                <TabsTrigger value="preview" className="h-7 gap-1.5 rounded-[5px] px-2.5 text-xs">
                  <EyeIcon className="size-3.5" />
                  Vista previa
                </TabsTrigger>
                <TabsTrigger value="code" className="h-7 gap-1.5 rounded-[5px] px-2.5 text-xs">
                  <CodeIcon className="size-3.5" />
                  Código
                </TabsTrigger>
                <TabsTrigger value="publish" className="h-7 gap-1.5 rounded-[5px] px-2.5 text-xs">
                  <RocketIcon className="size-3.5" />
                  Publicar
                </TabsTrigger>
              </TabsList>

              {activeFragment && (
                <div className="mx-auto flex h-8 min-w-0 max-w-md flex-1 items-center gap-0.5 rounded-md border bg-page px-0.5">
                  <Hint text="Recargar" side="bottom">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Recargar la vista previa"
                      onClick={() => {
                        setTabState("preview");
                        setRefreshKey((k) => k + 1);
                      }}
                      className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCcwIcon className="size-3.5" />
                    </Button>
                  </Hint>

                  <button
                    type="button"
                    disabled={!sandboxUrl}
                    onClick={handleCopyUrl}
                    title={copied ? "¡Copiado!" : "Copiar la URL"}
                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1.5 text-left font-mono text-xs text-muted-foreground transition-colors hover:text-foreground disabled:cursor-default"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {copied ? "¡Copiado!" : (sandboxUrl ?? "Sin URL disponible")}
                    </span>
                    {sandboxUrl &&
                      (copied ? (
                        <CheckIcon className="size-3.5 shrink-0" aria-hidden />
                      ) : (
                        <CopyIcon className="size-3.5 shrink-0 opacity-60" aria-hidden />
                      ))}
                  </button>

                  {sandboxUrl ? (
                    <Hint text="Abrir en una pestaña nueva" side="bottom">
                      <a
                        href={sandboxUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Abrir en una pestaña nueva"
                        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        <ExternalLinkIcon className="size-3.5" aria-hidden />
                      </a>
                    </Hint>
                  ) : (
                    <span className="flex size-7 shrink-0 items-center justify-center text-muted-foreground/40">
                      <ExternalLinkIcon className="size-3.5" aria-hidden />
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Tab Content */}
            <div className="min-h-0 flex-1 overflow-hidden bg-page">
              {tabState === "publish" ? (
                <PublicarPanel
                  businessId={businessId}
                  projectId={projectId}
                  hayVersion={activeFragment != null}
                  version={activeFragment ? { id: activeFragment.id, title: activeFragment.title ?? null } : null}
                  puedeEditar={puedeEditar}
                  puedePublicar={puedePublicar}
                  puedeDominios={puedeDominios}
                  generando={generando}
                  onPedirALaIA={pedirALaIA}
                />
              ) : !activeFragment ? (
                generando ? (
                  <Estado
                    icon={<Loader2 className="size-5 animate-spin" aria-hidden />}
                    title="Generando tu sitio…"
                    text="Cuando la IA termine, aquí verás la vista previa y el código."
                  />
                ) : (
                  <Estado
                    icon={<MonitorIcon className="size-5" aria-hidden />}
                    title="Todavía no hay una versión"
                    text="Cuando la IA termine de generar, aquí verás tu sitio funcionando y su código."
                  />
                )
              ) : (
                <>
                  <TabsContent value="preview" className="m-0 h-full p-2">
                    <FragmentWeb
                      key={activeFragment.id}
                      data={activeFragment}
                      refreshKey={refreshKey}
                      onSandboxUrlChange={handleSandboxUrlChange}
                    />
                  </TabsContent>
                  <TabsContent value="code" className="m-0 h-full min-h-0 bg-background">
                    <CodigoDeVersion key={activeFragment.id} fragmentId={activeFragment.id} />
                  </TabsContent>
                </>
              )}
            </div>
          </Tabs>
        </ResizablePanel>
      </ResizablePanelGroup>

      {historialAbierto && (
        <HistorialDeVersiones
          entradas={historial}
          models={models}
          activaId={activeFragment?.id ?? null}
          generando={generando}
          puedePublicar={puedePublicar ?? puedeEditar}
          onElegir={elegirVersion}
          onClose={() => setHistorialAbierto(false)}
        />
      )}
    </div>
  );
};

/** Los archivos se piden al abrir la pestana: pesan, y casi siempre se mira la vista. */
function CodigoDeVersion({ fragmentId }: { fragmentId: string }) {
  const fuente = useFuenteSitios();
  const [archivos, setArchivos] = useState<Archivos>({ estado: "cargando" });
  const [reintentar, setReintentar] = useState(0);

  useEffect(() => {
    let vigente = true;
    fuente.cargarFragmento(fragmentId).then((r) => {
      if (!vigente) return;
      setArchivos(r.ok ? { estado: "listo", files: r.fragment.files ?? {} } : { estado: "error", message: r.message });
    });
    return () => {
      vigente = false;
    };
  }, [fuente, fragmentId, reintentar]);

  if (archivos.estado === "cargando") {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Cargando el código…
      </div>
    );
  }
  if (archivos.estado === "error") {
    return (
      <Estado icon={<AlertCircleIcon className="size-5" aria-hidden />} title={archivos.message}>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setArchivos({ estado: "cargando" });
            setReintentar((n) => n + 1);
          }}
        >
          Reintentar
        </Button>
      </Estado>
    );
  }
  if (Object.keys(archivos.files).length === 0) {
    return (
      <Estado
        icon={<CodeIcon className="size-5" aria-hidden />}
        title="Esta versión no tiene archivos de código."
      />
    );
  }
  return <FileExplorer files={archivos.files} />;
}

export default ProjectView;
