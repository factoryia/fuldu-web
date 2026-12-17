/**
 * La cedula o el NIT del titular, revisados antes de guardarlos.
 *
 * Hasta el 14 de octubre de 2026 bastaban cinco caracteres cualesquiera
 * ("abcde" pasaba), y lo que se guarda aqui sale despues en los documentos
 * del negocio. Se quitan espacios y puntos -la gente escribe 1.020.304.050-
 * y lo demas tiene que ser un documento colombiano con forma de documento.
 */
export type Titular = "NATURAL" | "COMPANY";

export function limpiarDocumento(texto: string): string {
  return texto.replace(/[\s.]/g, "").trim();
}

/** El problema del documento, o null si esta bien. Recibe el texto ya limpio. */
export function problemaDelDocumento(titular: Titular, documento: string): string | null {
  if (!documento) return "Obligatorio";
  if (titular === "NATURAL") {
    return /^\d{5,10}$/.test(documento)
      ? null
      : "La cedula son entre 5 y 10 numeros, sin letras ni guiones.";
  }
  return /^\d{8,10}(-\d)?$/.test(documento)
    ? null
    : "El NIT son 9 numeros y, si lo tienes, el digito de verificacion con guion: 900123456-7.";
}
