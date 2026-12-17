import { uploadFile } from "@/lib/api";

/**
 * Las fotos que manda {@link GaleriaDeFotos} en un formulario, ya subidas y en
 * su orden final: "fotosOrden" trae "k:<clave>" para las que ya estaban y
 * "n:<i>" para la i-esima de "fotosNuevas". Las nuevas se suben aqui, en el
 * servidor, y se devuelven sus claves en el lugar que les toca.
 *
 * Para decoraciones y eventos (Pachamama, 22 oct 2026), que guardan la lista
 * entera de una vez. Los productos siguen con su propio camino.
 */
export async function fotosDelFormulario(formData: FormData): Promise<string[] | null> {
  if (!formData.has("fotosOrden")) return null;
  let orden: string[] = [];
  try {
    const v = JSON.parse(String(formData.get("fotosOrden") ?? "[]"));
    orden = Array.isArray(v) ? v.map(String) : [];
  } catch {
    orden = [];
  }
  const nuevas = formData.getAll("fotosNuevas").filter((f): f is File => f instanceof File && f.size > 0);
  const subidas = new Map<number, string>();
  for (const o of orden) {
    if (!o.startsWith("n:")) continue;
    const i = Number(o.slice(2));
    const archivo = nuevas[i];
    if (archivo && !subidas.has(i)) subidas.set(i, (await uploadFile(archivo)).key);
  }
  return orden
    .map((o) => (o.startsWith("k:") ? o.slice(2) : subidas.get(Number(o.slice(2)))))
    .filter((k): k is string => !!k);
}
