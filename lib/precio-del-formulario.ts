/**
 * El precio como lo escribe la gente, a centavos.
 *
 * "$50.000", "50.000", "50000" son todos cincuenta mil pesos. Se quitan los
 * separadores de miles y se multiplica por cien: en Colombia el punto separa
 * miles, y leer "50.000" como cincuenta pesos seria un desastre silencioso —el
 * producto quedaria publicado a un precio ridiculo sin que nada falle—. Es la
 * misma regla que ya usa el backend al importar el CSV.
 *
 * Los centavos tambien se leen: el formulario muestra un costo de 2352941
 * centavos como "23.529,41" (es-CO), y si la coma no se leyera como decimal, al
 * guardar la ficha sin tocar nada el costo quedaria multiplicado por cien. Por
 * eso el ultimo separador, si lo siguen solo uno o dos digitos al final, separa
 * los centavos: "23.529,41", "23529,41" y "23529.41" son lo mismo. Con tres
 * digitos detras ("50.000", "50,000") sigue siendo de miles.
 *
 * Aqui y no en la accion de guardar: el formulario la necesita tambien, para
 * saber si el precio cambio con la misma lectura con que se va a guardar, y un
 * modulo "use server" solo puede exportar funciones asincronas.
 */
export function centavos(valor: string): number | null | "invalido" {
  const limpio = valor.trim();
  if (limpio === "") return null;

  const decimal = /[.,](\d{1,2})$/.exec(limpio);
  const entera = decimal ? limpio.slice(0, decimal.index) : limpio;
  const fraccion = decimal ? decimal[1].padEnd(2, "0") : "00";

  const digitos = entera.replace(/[^0-9]/g, "");
  if (digitos === "" && !decimal) return "invalido";

  const total = Number(digitos || "0") * 100 + Number(fraccion);
  return Number.isSafeInteger(total) ? total : "invalido";
}
