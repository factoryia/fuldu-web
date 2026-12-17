/**
 * Los paises y su indicativo telefonico, para componer un numero internacional.
 *
 * <h3>Por que hacia falta</h3>
 *
 * Porque un telefono sin indicativo no es un telefono, y el sintoma era mudo:
 * el dueno autorizaba "3101234567" en Ajustes, WhatsApp entregaba
 * "573101234567", y los dos no coinciden. El asistente no le contestaba y en
 * ningun sitio decia por que —ni error, ni aviso: le respondia el agente de
 * atencion como a un cliente cualquiera—.
 *
 * <h3>La lista, y no una libreria</h3>
 *
 * Es una tabla de datos, no logica: nombres e indicativos que no cambian casi
 * nunca. `Intl` sabe traducir nombres de pais pero NO conoce los indicativos,
 * asi que la tabla hace falta igual; y traer una dependencia de telefonos para
 * esto seria pagar un arbol de dependencias por doscientas lineas de texto.
 *
 * Los nombres van sin tildes, como el resto del repositorio.
 */
export interface Pais {
  /** ISO 3166-1 alfa-2. De aqui sale tambien la bandera. */
  codigo: string;
  nombre: string;
  /** Solo digitos, sin el "+". Es como lo guarda el backend. */
  indicativo: string;
}

/**
 * Cuantos digitos tiene un telefono, indicativo incluido.
 *
 * Son los mismos limites que valida `AssistantChannel` en el backend: menos de
 * ocho no es un telefono y quince es el maximo de E.164. Se repiten aqui para
 * poder decirlo ANTES de mandar la peticion, no para decidirlo: quien manda
 * sigue siendo el backend.
 */
export const MIN_DIGITOS = 8;
export const MAX_DIGITOS = 15;

/**
 * Digitos que tienen que quedar despues de quitar un indicativo repetido.
 *
 * Es lo que evita destrozar un numero nacional que EMPIEZA por el indicativo
 * de su propio pais. Si al quitarlo queda un muneco de tres digitos, es que no
 * era un indicativo repetido: era parte del numero.
 */
const MINIMO_NACIONAL = 6;

export const PAISES: Pais[] = [
  { codigo: "AF", nombre: "Afganistan", indicativo: "93" },
  { codigo: "AL", nombre: "Albania", indicativo: "355" },
  { codigo: "DE", nombre: "Alemania", indicativo: "49" },
  { codigo: "AD", nombre: "Andorra", indicativo: "376" },
  { codigo: "AO", nombre: "Angola", indicativo: "244" },
  { codigo: "AI", nombre: "Anguila", indicativo: "1264" },
  { codigo: "AG", nombre: "Antigua y Barbuda", indicativo: "1268" },
  { codigo: "SA", nombre: "Arabia Saudita", indicativo: "966" },
  { codigo: "DZ", nombre: "Argelia", indicativo: "213" },
  { codigo: "AR", nombre: "Argentina", indicativo: "54" },
  { codigo: "AM", nombre: "Armenia", indicativo: "374" },
  { codigo: "AW", nombre: "Aruba", indicativo: "297" },
  { codigo: "AU", nombre: "Australia", indicativo: "61" },
  { codigo: "AT", nombre: "Austria", indicativo: "43" },
  { codigo: "AZ", nombre: "Azerbaiyan", indicativo: "994" },
  { codigo: "BS", nombre: "Bahamas", indicativo: "1242" },
  { codigo: "BD", nombre: "Banglades", indicativo: "880" },
  { codigo: "BB", nombre: "Barbados", indicativo: "1246" },
  { codigo: "BH", nombre: "Barein", indicativo: "973" },
  { codigo: "BE", nombre: "Belgica", indicativo: "32" },
  { codigo: "BZ", nombre: "Belice", indicativo: "501" },
  { codigo: "BJ", nombre: "Benin", indicativo: "229" },
  { codigo: "BM", nombre: "Bermudas", indicativo: "1441" },
  { codigo: "BY", nombre: "Bielorrusia", indicativo: "375" },
  { codigo: "BO", nombre: "Bolivia", indicativo: "591" },
  { codigo: "BA", nombre: "Bosnia y Herzegovina", indicativo: "387" },
  { codigo: "BW", nombre: "Botsuana", indicativo: "267" },
  { codigo: "BR", nombre: "Brasil", indicativo: "55" },
  { codigo: "BN", nombre: "Brunei", indicativo: "673" },
  { codigo: "BG", nombre: "Bulgaria", indicativo: "359" },
  { codigo: "BF", nombre: "Burkina Faso", indicativo: "226" },
  { codigo: "BI", nombre: "Burundi", indicativo: "257" },
  { codigo: "BT", nombre: "Butan", indicativo: "975" },
  { codigo: "CV", nombre: "Cabo Verde", indicativo: "238" },
  { codigo: "KH", nombre: "Camboya", indicativo: "855" },
  { codigo: "CM", nombre: "Camerun", indicativo: "237" },
  { codigo: "CA", nombre: "Canada", indicativo: "1" },
  { codigo: "QA", nombre: "Catar", indicativo: "974" },
  { codigo: "TD", nombre: "Chad", indicativo: "235" },
  { codigo: "CL", nombre: "Chile", indicativo: "56" },
  { codigo: "CN", nombre: "China", indicativo: "86" },
  { codigo: "CY", nombre: "Chipre", indicativo: "357" },
  { codigo: "VA", nombre: "Ciudad del Vaticano", indicativo: "379" },
  { codigo: "CO", nombre: "Colombia", indicativo: "57" },
  { codigo: "KM", nombre: "Comoras", indicativo: "269" },
  { codigo: "KP", nombre: "Corea del Norte", indicativo: "850" },
  { codigo: "KR", nombre: "Corea del Sur", indicativo: "82" },
  { codigo: "CI", nombre: "Costa de Marfil", indicativo: "225" },
  { codigo: "CR", nombre: "Costa Rica", indicativo: "506" },
  { codigo: "HR", nombre: "Croacia", indicativo: "385" },
  { codigo: "CU", nombre: "Cuba", indicativo: "53" },
  { codigo: "CW", nombre: "Curazao", indicativo: "599" },
  { codigo: "DK", nombre: "Dinamarca", indicativo: "45" },
  { codigo: "DM", nombre: "Dominica", indicativo: "1767" },
  { codigo: "EC", nombre: "Ecuador", indicativo: "593" },
  { codigo: "EG", nombre: "Egipto", indicativo: "20" },
  { codigo: "SV", nombre: "El Salvador", indicativo: "503" },
  { codigo: "AE", nombre: "Emiratos Arabes Unidos", indicativo: "971" },
  { codigo: "ER", nombre: "Eritrea", indicativo: "291" },
  { codigo: "SK", nombre: "Eslovaquia", indicativo: "421" },
  { codigo: "SI", nombre: "Eslovenia", indicativo: "386" },
  { codigo: "ES", nombre: "Espana", indicativo: "34" },
  { codigo: "US", nombre: "Estados Unidos", indicativo: "1" },
  { codigo: "EE", nombre: "Estonia", indicativo: "372" },
  { codigo: "SZ", nombre: "Esuatini", indicativo: "268" },
  { codigo: "ET", nombre: "Etiopia", indicativo: "251" },
  { codigo: "PH", nombre: "Filipinas", indicativo: "63" },
  { codigo: "FI", nombre: "Finlandia", indicativo: "358" },
  { codigo: "FJ", nombre: "Fiyi", indicativo: "679" },
  { codigo: "FR", nombre: "Francia", indicativo: "33" },
  { codigo: "GA", nombre: "Gabon", indicativo: "241" },
  { codigo: "GM", nombre: "Gambia", indicativo: "220" },
  { codigo: "GE", nombre: "Georgia", indicativo: "995" },
  { codigo: "GH", nombre: "Ghana", indicativo: "233" },
  { codigo: "GI", nombre: "Gibraltar", indicativo: "350" },
  { codigo: "GD", nombre: "Granada", indicativo: "1473" },
  { codigo: "GR", nombre: "Grecia", indicativo: "30" },
  { codigo: "GL", nombre: "Groenlandia", indicativo: "299" },
  { codigo: "GP", nombre: "Guadalupe", indicativo: "590" },
  { codigo: "GU", nombre: "Guam", indicativo: "1671" },
  { codigo: "GT", nombre: "Guatemala", indicativo: "502" },
  { codigo: "GF", nombre: "Guayana Francesa", indicativo: "594" },
  { codigo: "GN", nombre: "Guinea", indicativo: "224" },
  { codigo: "GQ", nombre: "Guinea Ecuatorial", indicativo: "240" },
  { codigo: "GW", nombre: "Guinea-Bisau", indicativo: "245" },
  { codigo: "GY", nombre: "Guyana", indicativo: "592" },
  { codigo: "HT", nombre: "Haiti", indicativo: "509" },
  { codigo: "HN", nombre: "Honduras", indicativo: "504" },
  { codigo: "HK", nombre: "Hong Kong", indicativo: "852" },
  { codigo: "HU", nombre: "Hungria", indicativo: "36" },
  { codigo: "IN", nombre: "India", indicativo: "91" },
  { codigo: "ID", nombre: "Indonesia", indicativo: "62" },
  { codigo: "IQ", nombre: "Irak", indicativo: "964" },
  { codigo: "IR", nombre: "Iran", indicativo: "98" },
  { codigo: "IE", nombre: "Irlanda", indicativo: "353" },
  { codigo: "IS", nombre: "Islandia", indicativo: "354" },
  { codigo: "KY", nombre: "Islas Caiman", indicativo: "1345" },
  { codigo: "FO", nombre: "Islas Feroe", indicativo: "298" },
  { codigo: "SB", nombre: "Islas Salomon", indicativo: "677" },
  { codigo: "VG", nombre: "Islas Virgenes Britanicas", indicativo: "1284" },
  { codigo: "VI", nombre: "Islas Virgenes de EE. UU.", indicativo: "1340" },
  { codigo: "IL", nombre: "Israel", indicativo: "972" },
  { codigo: "IT", nombre: "Italia", indicativo: "39" },
  { codigo: "JM", nombre: "Jamaica", indicativo: "1876" },
  { codigo: "JP", nombre: "Japon", indicativo: "81" },
  { codigo: "JO", nombre: "Jordania", indicativo: "962" },
  { codigo: "KZ", nombre: "Kazajistan", indicativo: "7" },
  { codigo: "KE", nombre: "Kenia", indicativo: "254" },
  { codigo: "KG", nombre: "Kirguistan", indicativo: "996" },
  { codigo: "KI", nombre: "Kiribati", indicativo: "686" },
  { codigo: "KW", nombre: "Kuwait", indicativo: "965" },
  { codigo: "LA", nombre: "Laos", indicativo: "856" },
  { codigo: "LS", nombre: "Lesoto", indicativo: "266" },
  { codigo: "LV", nombre: "Letonia", indicativo: "371" },
  { codigo: "LB", nombre: "Libano", indicativo: "961" },
  { codigo: "LR", nombre: "Liberia", indicativo: "231" },
  { codigo: "LY", nombre: "Libia", indicativo: "218" },
  { codigo: "LI", nombre: "Liechtenstein", indicativo: "423" },
  { codigo: "LT", nombre: "Lituania", indicativo: "370" },
  { codigo: "LU", nombre: "Luxemburgo", indicativo: "352" },
  { codigo: "MO", nombre: "Macao", indicativo: "853" },
  { codigo: "MK", nombre: "Macedonia del Norte", indicativo: "389" },
  { codigo: "MG", nombre: "Madagascar", indicativo: "261" },
  { codigo: "MY", nombre: "Malasia", indicativo: "60" },
  { codigo: "MW", nombre: "Malaui", indicativo: "265" },
  { codigo: "MV", nombre: "Maldivas", indicativo: "960" },
  { codigo: "ML", nombre: "Mali", indicativo: "223" },
  { codigo: "MT", nombre: "Malta", indicativo: "356" },
  { codigo: "MA", nombre: "Marruecos", indicativo: "212" },
  { codigo: "MQ", nombre: "Martinica", indicativo: "596" },
  { codigo: "MU", nombre: "Mauricio", indicativo: "230" },
  { codigo: "MR", nombre: "Mauritania", indicativo: "222" },
  { codigo: "MX", nombre: "Mexico", indicativo: "52" },
  { codigo: "FM", nombre: "Micronesia", indicativo: "691" },
  { codigo: "MD", nombre: "Moldavia", indicativo: "373" },
  { codigo: "MC", nombre: "Monaco", indicativo: "377" },
  { codigo: "MN", nombre: "Mongolia", indicativo: "976" },
  { codigo: "ME", nombre: "Montenegro", indicativo: "382" },
  { codigo: "MZ", nombre: "Mozambique", indicativo: "258" },
  { codigo: "MM", nombre: "Myanmar", indicativo: "95" },
  { codigo: "NA", nombre: "Namibia", indicativo: "264" },
  { codigo: "NR", nombre: "Nauru", indicativo: "674" },
  { codigo: "NP", nombre: "Nepal", indicativo: "977" },
  { codigo: "NI", nombre: "Nicaragua", indicativo: "505" },
  { codigo: "NE", nombre: "Niger", indicativo: "227" },
  { codigo: "NG", nombre: "Nigeria", indicativo: "234" },
  { codigo: "NO", nombre: "Noruega", indicativo: "47" },
  { codigo: "NC", nombre: "Nueva Caledonia", indicativo: "687" },
  { codigo: "NZ", nombre: "Nueva Zelanda", indicativo: "64" },
  { codigo: "OM", nombre: "Oman", indicativo: "968" },
  { codigo: "NL", nombre: "Paises Bajos", indicativo: "31" },
  { codigo: "PK", nombre: "Pakistan", indicativo: "92" },
  { codigo: "PW", nombre: "Palaos", indicativo: "680" },
  { codigo: "PS", nombre: "Palestina", indicativo: "970" },
  { codigo: "PA", nombre: "Panama", indicativo: "507" },
  { codigo: "PG", nombre: "Papua Nueva Guinea", indicativo: "675" },
  { codigo: "PY", nombre: "Paraguay", indicativo: "595" },
  { codigo: "PE", nombre: "Peru", indicativo: "51" },
  { codigo: "PF", nombre: "Polinesia Francesa", indicativo: "689" },
  { codigo: "PL", nombre: "Polonia", indicativo: "48" },
  { codigo: "PT", nombre: "Portugal", indicativo: "351" },
  { codigo: "PR", nombre: "Puerto Rico", indicativo: "1787" },
  { codigo: "GB", nombre: "Reino Unido", indicativo: "44" },
  { codigo: "CF", nombre: "Republica Centroafricana", indicativo: "236" },
  { codigo: "CZ", nombre: "Republica Checa", indicativo: "420" },
  { codigo: "CG", nombre: "Republica del Congo", indicativo: "242" },
  { codigo: "CD", nombre: "Republica Democratica del Congo", indicativo: "243" },
  { codigo: "DO", nombre: "Republica Dominicana", indicativo: "1809" },
  { codigo: "RW", nombre: "Ruanda", indicativo: "250" },
  { codigo: "RO", nombre: "Rumania", indicativo: "40" },
  { codigo: "RU", nombre: "Rusia", indicativo: "7" },
  { codigo: "WS", nombre: "Samoa", indicativo: "685" },
  { codigo: "KN", nombre: "San Cristobal y Nieves", indicativo: "1869" },
  { codigo: "SM", nombre: "San Marino", indicativo: "378" },
  { codigo: "VC", nombre: "San Vicente y las Granadinas", indicativo: "1784" },
  { codigo: "LC", nombre: "Santa Lucia", indicativo: "1758" },
  { codigo: "ST", nombre: "Santo Tome y Principe", indicativo: "239" },
  { codigo: "SN", nombre: "Senegal", indicativo: "221" },
  { codigo: "RS", nombre: "Serbia", indicativo: "381" },
  { codigo: "SC", nombre: "Seychelles", indicativo: "248" },
  { codigo: "SL", nombre: "Sierra Leona", indicativo: "232" },
  { codigo: "SG", nombre: "Singapur", indicativo: "65" },
  { codigo: "SY", nombre: "Siria", indicativo: "963" },
  { codigo: "SO", nombre: "Somalia", indicativo: "252" },
  { codigo: "LK", nombre: "Sri Lanka", indicativo: "94" },
  { codigo: "ZA", nombre: "Sudafrica", indicativo: "27" },
  { codigo: "SD", nombre: "Sudan", indicativo: "249" },
  { codigo: "SS", nombre: "Sudan del Sur", indicativo: "211" },
  { codigo: "SE", nombre: "Suecia", indicativo: "46" },
  { codigo: "CH", nombre: "Suiza", indicativo: "41" },
  { codigo: "SR", nombre: "Surinam", indicativo: "597" },
  { codigo: "TH", nombre: "Tailandia", indicativo: "66" },
  { codigo: "TW", nombre: "Taiwan", indicativo: "886" },
  { codigo: "TZ", nombre: "Tanzania", indicativo: "255" },
  { codigo: "TJ", nombre: "Tayikistan", indicativo: "992" },
  { codigo: "TL", nombre: "Timor Oriental", indicativo: "670" },
  { codigo: "TG", nombre: "Togo", indicativo: "228" },
  { codigo: "TO", nombre: "Tonga", indicativo: "676" },
  { codigo: "TT", nombre: "Trinidad y Tobago", indicativo: "1868" },
  { codigo: "TN", nombre: "Tunez", indicativo: "216" },
  { codigo: "TM", nombre: "Turkmenistan", indicativo: "993" },
  { codigo: "TR", nombre: "Turquia", indicativo: "90" },
  { codigo: "TV", nombre: "Tuvalu", indicativo: "688" },
  { codigo: "UA", nombre: "Ucrania", indicativo: "380" },
  { codigo: "UG", nombre: "Uganda", indicativo: "256" },
  { codigo: "UY", nombre: "Uruguay", indicativo: "598" },
  { codigo: "UZ", nombre: "Uzbekistan", indicativo: "998" },
  { codigo: "VU", nombre: "Vanuatu", indicativo: "678" },
  { codigo: "VE", nombre: "Venezuela", indicativo: "58" },
  { codigo: "VN", nombre: "Vietnam", indicativo: "84" },
  { codigo: "YE", nombre: "Yemen", indicativo: "967" },
  { codigo: "DJ", nombre: "Yibuti", indicativo: "253" },
  { codigo: "ZM", nombre: "Zambia", indicativo: "260" },
  { codigo: "ZW", nombre: "Zimbabue", indicativo: "263" },
];

/**
 * El que viene elegido.
 *
 * Colombia porque es donde estan los negocios que usan esto hoy, no porque el
 * codigo sepa de Colombia: es una entrada mas de la lista y se cambia en el
 * selector como cualquier otra.
 */
export const PAIS_POR_DEFECTO = "CO";

export function paisPorCodigo(codigo: string): Pais | undefined {
  return PAISES.find((p) => p.codigo === codigo);
}

/**
 * La bandera, a partir del codigo ISO.
 *
 * Las dos letras desplazadas al bloque de indicadores regionales. Sale de los
 * datos que ya hay, asi que no hay una segunda tabla de emojis que se pueda
 * desincronizar de la primera.
 */
export function banderaDe(codigo: string): string {
  return codigo
    .toUpperCase()
    .replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

function soloDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

/**
 * Lo que el usuario escribio, ya sin el indicativo que elegio al lado.
 *
 * Pegar un numero completo es lo normal —se copia de WhatsApp, de un contacto,
 * de un correo— y ahi viene el indicativo dentro. Sin esto, elegir Colombia y
 * pegar "+573101234567" mandaba "57573101234567": un numero que no existe y
 * que el backend acepta sin pestanear, porque tiene catorce digitos.
 *
 * Solo se quita si lo que queda sigue pareciendo un numero. Un nacional que
 * empiece de verdad por los digitos de su propio indicativo se conserva
 * entero, que es lo contrario de adivinar.
 */
export function numeroNacional(escrito: string, indicativo: string): string {
  const digitos = soloDigitos(escrito);
  if (!indicativo || !digitos.startsWith(indicativo)) return digitos;

  const resto = digitos.slice(indicativo.length);
  return resto.length >= MINIMO_NACIONAL ? resto : digitos;
}

/**
 * El numero internacional que se le manda al backend.
 *
 * Con el "+" delante: el backend se queda con los digitos —lo hace desde antes
 * de que existiera esta pantalla— y asi lo que viaja es lo mismo que el
 * usuario ve escrito debajo del campo. Cadena vacia si no hay nada que
 * componer, para que el boton sepa que no hay nada que mandar.
 */
export function aE164(indicativo: string, escrito: string): string {
  const nacional = numeroNacional(escrito, indicativo);
  return nacional ? `+${indicativo}${nacional}` : "";
}

/**
 * Si ese numero tiene una pinta razonable, con los mismos limites que el
 * backend. No valida que exista: eso no se puede saber hasta que escriba.
 */
export function pareceCompleto(e164: string): boolean {
  const digitos = soloDigitos(e164);
  return digitos.length >= MIN_DIGITOS && digitos.length <= MAX_DIGITOS;
}
