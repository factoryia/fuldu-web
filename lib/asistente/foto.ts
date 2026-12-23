/** El lado mas largo con que se manda una foto: la letra de una orden se lee y no pesa. */
const LADO_MAXIMO = 2000;

/** La foto en JPEG y sin pasar de {@link LADO_MAXIMO}. Si el navegador no puede, va como esta. */
export async function achicarFoto(foto: File): Promise<File> {
  try {
    const imagen = await createImageBitmap(foto);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    lienzo.getContext("2d")!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    imagen.close();
    const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, "image/jpeg", 0.88));
    return blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : foto;
  } catch {
    return foto;
  }
}
