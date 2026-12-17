import Link from "next/link";

import { BrandMark } from "@/components/auth/brand-mark";

/**
 * Pie publico.
 *
 * Ademas de navegacion, es donde viven los datos de la empresa que presta el
 * servicio y los enlaces legales. No es relleno: quien evalua la plataforma
 * (un cliente o el equipo de revision de Meta) busca exactamente eso.
 */

const COLUMNS = [
  {
    title: "Producto",
    links: [
      { href: "#producto", label: "Producto" },
      { href: "#funciones", label: "Funciones" },
      { href: "#asistente", label: "Asistente por WhatsApp" },
            { href: "#canales", label: "Canales" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { href: "/registro", label: "Crear cuenta" },
      { href: "/login", label: "Entrar" },
      { href: "/recuperar", label: "Recuperar acceso" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacidad", label: "Politica de privacidad" },
      { href: "/terminos", label: "Condiciones del servicio" },
      { href: "/eliminacion-de-datos", label: "Eliminacion de datos" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer id="empresa" className="border-t border-auth-line bg-auth-card">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5">
              <BrandMark className="mx-0 size-8" />
              <span className="text-[17px] font-semibold tracking-[-0.02em] text-auth-title">
                mezzi
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-auth-subtle">
              Atencion al cliente con IA por WhatsApp, Instagram, Facebook y correo, para pequenas y medianas empresas.
            </p>

            <dl className="mt-6 space-y-1.5 text-sm text-auth-subtle">
              <div>
                <dt className="sr-only">Empresa</dt>
                <dd className="font-medium text-auth-title">Factory AI S.A.S.</dd>
              </div>
              <div>
                <dt className="sr-only">Direccion</dt>
                <dd>Villavicencio, Meta, Colombia</dd>
              </div>
              <div>
                <dt className="sr-only">Correo</dt>
                <dd>
                  <a
                    href="mailto:hola@mezzi.app"
                    className="underline-offset-4 transition-colors duration-150 hover:text-auth-title hover:underline"
                  >
                    hola@mezzi.app
                  </a>
                </dd>
              </div>
              <div>
                <dt className="sr-only">Sitio corporativo</dt>
                <dd>
                  <a
                    href="https://factoryai.io"
                    target="_blank"
                    rel="noreferrer"
                    className="underline-offset-4 transition-colors duration-150 hover:text-auth-title hover:underline"
                  >
                    factoryai.io
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h2 className="text-sm font-semibold text-auth-title">{column.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {/* Las anclas de la propia pagina no pasan por el router. */}
                    {link.href.startsWith("#") ? (
                      <a
                        href={link.href}
                        className="text-sm text-auth-subtle underline-offset-4 transition-colors duration-150 hover:text-auth-title hover:underline"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-sm text-auth-subtle underline-offset-4 transition-colors duration-150 hover:text-auth-title hover:underline"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-auth-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-auth-subtle">
            &copy; {new Date().getFullYear()} Factory AI S.A.S. Todos los derechos reservados.
          </p>
          <p className="max-w-xl text-xs leading-relaxed text-auth-subtle">
            mezzi es un producto de Factory AI S.A.S. WhatsApp es una marca registrada de Meta
            Platforms, Inc. mezzi no esta afiliado ni patrocinado por Meta.
          </p>
        </div>
      </div>
    </footer>
  );
}
