"use client";

import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * El arbol de archivos de una version. En Nextly iba sobre el Sidebar de
 * shadcn con indicadores animados; aqui es la lista sobria de v0: filas de
 * 28 px en Geist Mono, carpeta con chevron y el archivo abierto resaltado.
 */
export interface TreeItem {
  label: string;
  /** Ruta completa del archivo (solo las hojas). */
  value?: string;
  children?: TreeItem[];
}

interface TreeViewProps {
  data: TreeItem[];
  value: string | null;
  onSelect: (value: string) => void;
}

export const TreeView = ({ data, value, onSelect }: TreeViewProps) => {
  return (
    <nav aria-label="Archivos" className="py-2 font-mono text-xs">
      <ul className="space-y-px">
        {data.map((item) => (
          <Tree key={item.value ?? item.label} item={item} selectedValue={value} onSelect={onSelect} level={0} />
        ))}
      </ul>
    </nav>
  );
};

interface TreeProps {
  item: TreeItem;
  selectedValue: string | null;
  onSelect: (value: string) => void;
  level: number;
}

const Tree = ({ item, selectedValue, onSelect, level }: TreeProps) => {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = item.children && item.children.length > 0;
  const indent = { paddingLeft: `${8 + level * 12}px` };

  // Leaf node = file
  if (!hasChildren) {
    const isSelected = selectedValue === item.value;
    return (
      <li>
        <button
          type="button"
          aria-current={isSelected ? "true" : undefined}
          onClick={() => item.value && onSelect(item.value)}
          style={indent}
          className={cn(
            "flex h-7 w-full items-center gap-1.5 pr-2 text-left transition-colors",
            isSelected
              ? "bg-accent text-foreground"
              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
          )}
        >
          <span className="size-3.5 shrink-0" aria-hidden />
          <FileIcon className="size-3.5 shrink-0 opacity-70" aria-hidden />
          <span className="truncate">{item.label}</span>
        </button>
      </li>
    );
  }

  // Folder with children
  return (
    <li>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((o) => !o)}
        style={indent}
        className="flex h-7 w-full items-center gap-1.5 pr-2 text-left text-foreground transition-colors hover:bg-accent/60"
      >
        <ChevronRightIcon
          className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-150", isOpen && "rotate-90")}
          aria-hidden
        />
        {isOpen ? (
          <FolderOpenIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        ) : (
          <FolderIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <span className="truncate">{item.label}</span>
      </button>
      {isOpen && (
        <ul className="space-y-px">
          {item.children?.map((child) => (
            <Tree
              key={child.value ?? child.label}
              item={child}
              selectedValue={selectedValue}
              onSelect={onSelect}
              level={level + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
};
