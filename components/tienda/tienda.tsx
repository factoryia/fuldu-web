import Image from "next/image";
import { ShoppingBag } from "lucide-react";

import { tokens } from "@/components/tienda/motor";
import { Catalogo, Lista, Vitrina } from "@/components/tienda/plantillas";
import type { Storefront } from "@/types";

/**
 * La tienda que ve un comprador.
 *
 * <h3>Un motor, N apariencias</h3>
 *
 * Esta pantalla arma el marco -portada, colores, tipografia- y le pasa el
 * catalogo a la plantilla que el negocio eligio. Las plantillas cambian la
 * FORMA; el precio y el boton de pedido salen del motor y son iguales para
 * todas. Esa separacion es lo que evita acabar con una tienda distinta por
 * cliente que nadie pueda depurar.
 *
 * <h3>Sin carrito, y es una decision</h3>
 *
 * Cada producto lleva a WhatsApp con el mensaje ya escrito. mezzi no toca la
 * plata de nadie, y un negocio pequeno cierra por WhatsApp de todas formas.
 * Un checkout a medias -que cobra pero no sabe despachar, devolver ni
 * conciliar- es peor que no tenerlo.
 *
 * <h3>Componente de servidor</h3>
 *
 * No hay estado que llevar. Sin JavaScript de cliente abre rapido en el
 * telefono de alguien con mala senal, que es donde de verdad se abre esto.
 */
const PLANTILLAS = {
  CATALOGO: Catalogo,
  VITRINA: Vitrina,
  LISTA: Lista,
} as const;

export function Tienda({ tienda }: { tienda: Storefront }) {
  // Una plantilla que ya no exista -retirada, o un dato viejo- no puede dejar
  // la tienda en blanco: se cae a la de arranque, que siempre se ve bien.
  const Plantilla = PLANTILLAS[tienda.theme.template] ?? Catalogo;
  const conPortada = tienda.theme.heroImageUrl != null;

  return (
    <main
      className="min-h-screen pb-16"
      style={{ ...tokens(tienda), backgroundColor: "var(--fondo)", color: "var(--tinta)" }}
    >
      {conPortada ? (
        <header className="relative">
          <div className="relative h-56 w-full sm:h-80">
            <Image
              src={tienda.theme.heroImageUrl!}
              alt=""
              fill
              sizes="100vw"
              unoptimized
              priority
              className="object-cover"
            />
            {/*
              La capa oscura no es decoracion: sin ella el titulo desaparece
              sobre una foto clara, y el dueno no puede saber de antemano
              como quedara con la suya.
            */}
            <div className="absolute inset-0 bg-black/45" aria-hidden />
          </div>

          <div className="absolute inset-x-0 bottom-0">
            <div className="mx-auto max-w-5xl px-4 pb-8 text-white sm:px-6">
              <Cabecera tienda={tienda} sobreFoto />
            </div>
          </div>
        </header>
      ) : (
        <header className="border-b" style={{ borderColor: "var(--linea)" }}>
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
            <Cabecera tienda={tienda} />
          </div>
        </header>
      )}

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {tienda.products.length === 0 ? (
          <div className="py-16 text-center">
            <ShoppingBag className="mx-auto size-8 opacity-40" aria-hidden />
            <p className="mt-3 text-sm" style={{ color: "var(--suave)" }}>
              Todavia no hay nada publicado.
            </p>
          </div>
        ) : (
          <Plantilla tienda={tienda} />
        )}
      </div>
    </main>
  );
}

function Cabecera({ tienda, sobreFoto = false }: { tienda: Storefront; sobreFoto?: boolean }) {
  const subtitulo =
    tienda.theme.heroSubtitle ??
    (tienda.whatsapp ? "Escribenos por WhatsApp y te atendemos de una." : "Nuestro catalogo.");

  return (
    <div className="flex items-center gap-4">
      {tienda.logoUrl && (
        <Image
          src={tienda.logoUrl}
          alt=""
          width={56}
          height={56}
          unoptimized
          className="size-14 shrink-0 rounded-xl bg-white object-contain p-1"
        />
      )}

      <div className="min-w-0">
        <h1 className="text-2xl font-semibold sm:text-3xl">{tienda.theme.heroTitle}</h1>
        <p
          className="mt-1 text-sm"
          style={{ color: sobreFoto ? "rgba(255,255,255,.85)" : "var(--suave)" }}
        >
          {subtitulo}
        </p>
      </div>
    </div>
  );
}
