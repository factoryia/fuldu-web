"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useState, useMemo, useCallback, Fragment } from "react";
import { Hint } from "./hint";
import { Button } from "./ui/button";
import { CodeView } from "./code-view";
import {
  ResizablePanel,
  ResizablePanelGroup,
  ResizableHandle,
} from "./ui/resizable";
import { TreeView, TreeItem } from "./tree-view";
import { archivoInicial, construirArbol, type NodoArchivo } from "@/lib/sitios";

type FileCollection = { [path: string]: string };

// La ruta del archivo abierto, en Geist Mono como en v0: carpetas en gris y el
// archivo en primer plano.
const FileBreadcrumb = ({ filepath }: { filepath: string }) => {
  const pathSegments = filepath.split("/").filter(Boolean);
  return (
    <p className="min-w-0 truncate font-mono text-xs" title={filepath}>
      {pathSegments.map((seg, i) => {
        const isLast = i === pathSegments.length - 1;
        return (
          <Fragment key={i}>
            <span className={isLast ? "text-foreground" : "text-muted-foreground"}>{seg}</span>
            {!isLast && <span className="px-1 text-muted-foreground/60">/</span>}
          </Fragment>
        );
      })}
    </p>
  );
};

// El arbol de lib/sitios (carpetas primero, por nombre) en la forma de TreeView.
function convertFilesToTreeItems(files: FileCollection): TreeItem[] {
  const toItem = (n: NodoArchivo): TreeItem =>
    n.hijos ? { label: n.nombre, children: n.hijos.map(toItem) } : { label: n.nombre, value: n.ruta };
  return construirArbol(files).map(toItem);
}

interface FileExplorerProps {
  files: FileCollection;
}

export const FileExplorer = ({ files }: FileExplorerProps) => {
  const [copied, setCopied] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(() => archivoInicial(files));

  const treeData = useMemo(() => convertFilesToTreeItems(files), [files]);

  const handleFileSelect = useCallback(
    (filePath: string) => {
      if (filePath in files) setSelectedFile(filePath);
    },
    [files]
  );

  const handleCopy = useCallback(() => {
    if (selectedFile) {
      navigator.clipboard?.writeText(files[selectedFile]).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [selectedFile, files]);

  return (
    <ResizablePanelGroup direction="horizontal">
      {/* Sidebar */}
      <ResizablePanel defaultSize={24} minSize={15} maxSize={40} className="bg-page">
        {/* ResizablePanel forces overflow:hidden inline, so scroll inside a child */}
        <div className="h-full overflow-y-auto">
          <TreeView data={treeData} value={selectedFile} onSelect={handleFileSelect} />
        </div>
      </ResizablePanel>

      <ResizableHandle className="w-px bg-border transition-colors hover:bg-ring" />

      {/* Code viewer */}
      <ResizablePanel defaultSize={76} minSize={50}>
        {selectedFile && selectedFile in files ? (
          <div className="flex h-full w-full flex-col">
            {/* Breadcrumb + copy button */}
            <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3">
              <FileBreadcrumb filepath={selectedFile} />
              <Hint text={copied ? "¡Copiado!" : "Copiar"} side="bottom">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Copiar el archivo"
                  onClick={handleCopy}
                  className="size-7 text-muted-foreground hover:text-foreground"
                >
                  {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
                </Button>
              </Hint>
            </div>

            {/* Code content */}
            <div className="min-h-0 flex-1 overflow-auto">
              <CodeView path={selectedFile} code={files[selectedFile]} />
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Elige un archivo para ver su contenido
          </div>
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
};
