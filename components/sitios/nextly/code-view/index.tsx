"use client";

import Prism from "prismjs";
import { useEffect, useRef } from "react";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-css";
import "prismjs/components/prism-json";
import "./code-theme.css";
import { lenguajeDe } from "@/lib/sitios";

interface Props {
  code: string;
  /** La ruta del archivo: de ella sale el lenguaje (lib/sitios). */
  path: string;
}

export const CodeView = ({ code, path }: Props) => {
  const ref = useRef<HTMLElement>(null);
  const lang = lenguajeDe(path);

  // Solo este bloque (Nextly hacia Prism.highlightAll() sobre toda la pagina).
  useEffect(() => {
    if (ref.current && lang !== "plain") Prism.highlightElement(ref.current);
  }, [code, lang]);

  return (
    <pre data-lang={lang} className="codigo-sitio m-0 border-none bg-transparent p-4 text-[13px]">
      <code ref={ref} className={`language-${lang}`}>
        {code}
      </code>
    </pre>
  );
};
