/** Una foto del celular en JPG y de hasta 1600 px: pesa cerca de 300 KB en vez de 5 MB. */
export async function fotoLigera(archivo: File, lado = 1600): Promise<Blob> {
  // createImageBitmap ya endereza la foto segun como se sostuvo el celular.
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("sin canvas");
  // Un PNG transparente saldria negro.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return new Promise((si, no) => lienzo.toBlob((b) => (b ? si(b) : no(new Error("sin foto"))), "image/jpeg", 0.8));
}
