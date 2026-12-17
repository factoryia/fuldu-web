/**
 * El precio como lo escribe la gente, a centavos.
 *
 * "$50.000", "50.000", "50000" son todos cincuenta mil pesos. Se quitan los
 * separadores y se multiplica por cien: en Colombia el punto separa miles, y
 * leer "50.000" como cincuenta pesos seria un desastre silencioso —el producto
 * quedaria publicado a un precio ridiculo sin que nada falle—. Es la misma
 * regla que ya usa el backend al importar el CSV.
 *
 * Aqui y no en la accion de guardar: el formulario la necesita tambien, para
 * saber si el precio cambio con la misma lectura con que se va a guardar, y un
 * modulo "use server" solo puede exportar funciones asincronas.
 */
export function centavos(valor: string): number | null | "invalido" {
  const limpio = valor.trim();
  if (limpio === "") return null;

  const digitos = limpio.replace(/[^0-9]/g, "");
  if (digitos === "") return "invalido";

  const pesos = Number(digitos);
  return Number.isSafeInteger(pesos * 100) ? pesos * 100 : "invalido";
}
