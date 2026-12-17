import type { ComponentType, ReactNode } from "react";
import { Menu } from "lucide-react";

import { IconoMenu } from "@/lib/editor/iconos";
import { resolverEnlace, normalizarAccion } from "@/lib/editor/enlaces";
import { clasesEnlace, estilosMarca, estilosMenu } from "@/lib/editor/tipografia-nav";
import { IconoCarrito } from "@/components/tienda/carrito-ui";
import type { Storefront } from "@/types";

type EnlaceNav = {
  texto?: string;
  icono?: string;
  estilo?: string;
  clasesExtra?: string;
  accion?: unknown;
  url?: string;
};

const TAMANO_LOGO: Record<string, string> = {
  PEQUENO: "size-8",
  NORMAL: "size-10",
  GRANDE: "size-16",
  ENORME: "size-24",
};

function ItemEnlace({
  item,
  tienda,
  className = "",
}: {
  item: EnlaceNav;
  tienda: Storefront;
  className?: string;
}) {
  if (!item.texto) return null;
  if (normalizarAccion(item.accion ?? item.url).tipo === "CARRITO") {
    return null;
  }
  const destino = resolverEnlace(item.accion ?? item.url, tienda);
  const clase = `${clasesEnlace(item)} ${className}`.trim();
  const cuerpo = (
    <>
      <IconoMenu nombre={item.icono} className="size-4 shrink-0" />
      <span>{item.texto}</span>
    </>
  );

  if (!destino) {
    return <span className={clase}>{cuerpo}</span>;
  }

  return (
    <a
      href={destino.href}
      className={clase}
      {...(destino.nuevaPestana ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {cuerpo}
    </a>
  );
}

export function NavbarBloque({
  props,
  tienda,
  Boton,
}: {
  props: Record<string, any>;
  tienda: Storefront;
  Boton: ComponentType<{
    texto?: string;
    accion?: unknown;
    tienda?: Storefront;
    tipo?: string;
  }>;
}) {
  const nombre = String(props.nombreMarca ?? "").trim() || tienda.name;
  const logoUrl = props.logo?.imagenUrl || tienda.logoUrl;
  const enlaces: EnlaceNav[] = props.enlaces ?? [];
  const marcaEstilo = estilosMarca(props.tipografia, tienda);
  const menu = estilosMenu(props.tipografia, tienda);
  const muestraBoton =
    props.mostrarBoton === true ||
    (props.mostrarBoton === undefined && Boolean(String(props.textoBoton ?? "").trim()));
  const distribucion = String(props.distribucion ?? "MARCA_IZQ");
  const posicionCarrito = String(props.posicionCarrito ?? "ACCIONES");
  const tamanoLogo = TAMANO_LOGO[String(props.tamanoLogo ?? "NORMAL")] ?? TAMANO_LOGO.NORMAL;
  const tamanoCarrito = String(props.tamanoCarrito ?? "NORMAL");

  const carrito =
    props.mostrarCarrito === true ? <IconoCarrito tamano={tamanoCarrito} /> : null;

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

  const marca = (
    <div className="flex min-w-0 items-center gap-3">
      {posicionCarrito === "CON_MARCA" && carrito}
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

  const nav = enlaces.length > 0 && (
    <nav className={`hidden items-center gap-5 sm:flex ${menu.className}`} style={menu.style}>
      {enlaces.map((e, i) => (
        <ItemEnlace key={i} item={e} tienda={tienda} />
      ))}
    </nav>
  );

  const boton = muestraBoton && props.textoBoton ? (
    <Boton
      texto={props.textoBoton}
      accion={props.botonAccion ?? { tipo: "WHATSAPP", valor: "" }}
      tienda={tienda}
      tipo="SOLIDO"
    />
  ) : null;

  const hamburguesa = enlaces.length > 0 && (
    <details className="relative sm:hidden">
      <summary
        className="flex cursor-pointer list-none items-center justify-center rounded-lg border p-2 [&::-webkit-details-marker]:hidden"
        style={{ borderColor: "var(--linea)" }}
        aria-label="Abrir menu"
      >
        <Menu className="size-5" aria-hidden />
      </summary>
      <nav
        className={`absolute right-0 top-full z-40 mt-2 min-w-44 rounded-xl border p-2 shadow-lg ${menu.className}`}
        style={{ borderColor: "var(--linea)", backgroundColor: "var(--fondo)", ...menu.style }}
      >
        {enlaces.map((e, i) => (
          <ItemEnlace key={i} item={e} tienda={tienda} className="block w-full rounded-lg px-3 py-2" />
        ))}
      </nav>
    </details>
  );

  const acciones = (
    <div className="flex items-center gap-3">
      {nav}
      {boton}
      {(posicionCarrito === "ACCIONES" || posicionCarrito === "DERECHA") && carrito}
      {hamburguesa}
    </div>
  );

  return (
    <div className={marco(distribucion)} style={{ borderColor: "var(--linea)" }}>
      {distribucion === "MARCA_CENTRO" ? (
        <>
          <div className="flex min-w-0 items-center justify-start gap-3">
            {posicionCarrito === "IZQUIERDA" && carrito}
            {nav}
          </div>
          <div className="flex justify-center">{marca}</div>
          <div className="flex items-center justify-end gap-3">
            {boton}
            {posicionCarrito !== "CON_MARCA" && posicionCarrito !== "IZQUIERDA" && carrito}
            {hamburguesa}
          </div>
        </>
      ) : (
        <>
          {posicionCarrito === "IZQUIERDA" && carrito}
          {orden(distribucion, marca, acciones)}
        </>
      )}
    </div>
  );
}

function marco(distribucion: string) {
  if (distribucion === "APILADO") {
    return "flex flex-col items-center gap-3 border-b py-4";
  }
  if (distribucion === "MARCA_CENTRO") {
    return "grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b py-4";
  }
  const justificar =
    distribucion === "TODO_IZQ"
      ? "justify-start"
      : distribucion === "TODO_DER"
        ? "justify-end"
        : "justify-between";
  return `flex items-center gap-4 border-b py-4 ${justificar}`;
}

function orden(distribucion: string, marca: ReactNode, acciones: ReactNode) {
  if (distribucion === "MARCA_DER") {
    return (
      <>
        {acciones}
        {marca}
      </>
    );
  }
  return (
    <>
      {marca}
      {acciones}
    </>
  );
}
