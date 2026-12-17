"use client";

import { estilosMarca } from "@/lib/editor/tipografia-nav";
import type { PropsDeRender } from "@/lib/editor/tipos";

const TAMANO_LOGO: Record<string, string> = {
  PEQUENO: "size-8",
  NORMAL: "size-10",
  GRANDE: "size-16",
  ENORME: "size-24",
};

/** Logo y nombre sueltos, para meterlos en un Contenedor y moverlos. */
export function MarcaBloque({ props, tienda }: PropsDeRender) {
  const nombre = String(props.nombreMarca ?? "").trim() || tienda.name;
  const logoUrl = props.logo?.imagenUrl || tienda.logoUrl;
  const marcaEstilo = estilosMarca(props.tipografia, tienda);
  const tamanoLogo = TAMANO_LOGO[String(props.tamanoLogo ?? "NORMAL")] ?? TAMANO_LOGO.NORMAL;
  const logo =
    props.mostrarLogo !== false && logoUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={props.logo?.alt ?? nombre}
        className={`${tamanoLogo} shrink-0 rounded-lg bg-white object-contain p-0.5`}
      />
    ) : null;
  const titulo =
    props.mostrarNombre !== false ? (
      <span className={marcaEstilo.className} style={marcaEstilo.style}>
        {nombre}
      </span>
    ) : null;

  return (
    <div className="flex min-w-0 items-center gap-3">
      {props.ordenMarca === "NOMBRE_LOGO" ? (
        <>
          {titulo}
          {logo}
        </>
      ) : (
        <>
          {logo}
          {titulo}
        </>
      )}
    </div>
  );
}
