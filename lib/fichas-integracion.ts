import type { TextosDeFicha } from "@/components/ajustes/integracion-ficha";

/**
 * Los textos de cada integracion.
 *
 * Aparte del componente para que la pantalla sea una sola y las palabras
 * cambien: son los textos, no el comportamiento, lo que distingue conectar un
 * calendario de conectar una carpeta.
 */
export function textosDeCalendario(
  nombre: string,
  logo: string,
  proveedor: "Google" | "Microsoft",
): TextosDeFicha {
  return {
    nombre,
    logo,
    proveedor,
    subtitulo: "Las citas de tu agenda aparecen en tu calendario.",
    conectado: "Cuenta conectada. Elige abajo en que calendario quieres las citas.",
    tituloDestino: "En que calendario",
    ayudaDestino:
      "Las citas se crean en el que elijas. Los de solo lectura salen apagados: no se puede escribir en ellos.",
    sinDestinos:
      "Tu cuenta no devolvio ningun calendario. Abre Outlook o Google Calendar, comprueba que tienes al menos uno, y vuelve a conectar.",
    etiquetaPrincipal: "Tu calendario principal",
    capacidades: [
      "Las citas que agenda el agente aparecen en tu calendario",
      "Si mueves o cancelas la cita, el evento se mueve o se quita",
      "No se manda lo que el equipo apunta en las notas internas",
    ],
    aviso:
      `Al conectar ${nombre}, mezzi crea y mueve los eventos de las citas que agendes aqui. ` +
      `Se abre la pantalla de ${proveedor} y eliges la cuenta: tu contrasena no pasa por mezzi. ` +
      "Puedes desconectar cuando quieras, y los eventos que ya estan se quedan.",
  };
}

export const TEXTOS_DRIVE: TextosDeFicha = {
  nombre: "Google Drive",
  logo: "/logos/channels/google-drive.svg",
  proveedor: "Google",
  subtitulo: "Los archivos de una carpeta alimentan al agente.",
  conectado: "Cuenta conectada. Elige abajo que carpeta lee el agente.",
  tituloDestino: "Que carpeta",
  ayudaDestino:
    "Solo se lee esa carpeta, y no sus subcarpetas. Todo lo que este dentro puede acabar en una respuesta al cliente.",
  sinDestinos: "No encontramos carpetas en tu Drive.",
  etiquetaPrincipal: "Principal",
  capacidades: [
    "Los archivos de la carpeta entran como conocimiento del agente",
    "Si cambias un archivo en Drive, se vuelve a leer solo",
    "Los documentos de Google se convierten a texto para poder leerlos",
  ],
  aviso:
    "Al conectar Google Drive, mezzi LEE los archivos de la carpeta que elijas para que el " +
    "agente pueda contestar con ellos. No crea, no mueve y no borra nada de tu Drive. Se abre " +
    "la pantalla de Google y eliges la cuenta: tu contrasena no pasa por mezzi. Al desconectar, " +
    "los documentos que ya entraron se quedan en el conocimiento.",
};
