import Image from "next/image";

export const metadata = { title: "Mensajes" };

/**
 * Hueco del hilo mientras no hay conversacion abierta.
 *
 * La mascota marca el centro: un icono gris hacia que la bandeja se sintiera
 * vacia y fria. El texto es el del panel (elegir un chat), no el de un
 * chatbot de cliente: aqui quien mira es quien atiende.
 */
export default function InboxPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Image
        src="/logos/mascota.png"
        alt=""
        width={200}
        height={200}
        priority
        className="mb-6 size-40 object-contain dark:mix-blend-screen sm:size-48"
      />
      <h1 className="max-w-sm text-lg font-semibold tracking-tight text-foreground sm:text-xl">
        Aun no tienes una conversacion abierta
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Elige un chat de la lista para empezar a atender.
      </p>
    </div>
  );
}
