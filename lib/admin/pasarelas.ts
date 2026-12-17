export type PaymentProviderId = "WOMPI" | "BOLD" | "EPAYCO" | "MERCADO_PAGO";

export type PaymentEnvironment = "TEST" | "LIVE";

export interface PaymentProviderConfig {
  provider: PaymentProviderId;
  connected: boolean;
  environment: PaymentEnvironment;
  publicKey: string | null;
  privateKeySet: boolean;
  webhookSecretSet: boolean;
  /** Wompi: el secreto con que se firma el checkout. Bold firma con la llave secreta. */
  integritySecretSet?: boolean;
  webhookUrl: string;
  connectedAt: string | null;
}

export interface PasarelaCatalogo {
  id: PaymentProviderId;
  nombre: string;
  descripcion: string;
  disponible: boolean;
  ayuda?: string;
}

export const PASARELAS_CATALOGO: PasarelaCatalogo[] = [
  {
    id: "WOMPI",
    nombre: "Wompi",
    descripcion: "Tarjeta, PSE, Nequi y Bancolombia.",
    disponible: true,
    ayuda:
      "Copia la llave publica, la privada, el secreto de eventos y el secreto de integridad desde Desarrolladores en el panel de Wompi.",
  },
  {
    id: "BOLD",
    nombre: "Bold",
    descripcion: "Link de pago y datafono virtual.",
    disponible: true,
    ayuda:
      "En Bold hay dos llaves: la de identidad (publica) y la secreta. Pega las dos y configura el webhook con la URL de abajo.",
  },
  {
    id: "EPAYCO",
    nombre: "ePayco",
    descripcion: "Multiples medios de pago en Colombia.",
    disponible: false,
  },
  {
    id: "MERCADO_PAGO",
    nombre: "Mercado Pago",
    descripcion: "Cobros en Latinoamerica.",
    disponible: false,
  },
];

export function pasarelaDe(id: PaymentProviderId): PasarelaCatalogo {
  return PASARELAS_CATALOGO.find((p) => p.id === id)!;
}

export function pasarelasVisibles(configs: PaymentProviderConfig[]) {
  const porId = new Map(configs.map((c) => [c.provider, c]));
  return PASARELAS_CATALOGO.map((catalogo) => ({
    catalogo,
    config: porId.get(catalogo.id) ?? null,
  }));
}

/** Un campo del formulario de una pasarela: como se llama en ESA pasarela. */
export interface CampoDePasarela {
  label: string;
  placeholder: string;
  /** Lo que se dice debajo del campo. */
  ayuda?: string;
}

export interface CamposDePasarela {
  publicKey: CampoDePasarela;
  privateKey: CampoDePasarela;
  /** Null = la pasarela no lo usa y el campo no se pinta. */
  webhookSecret: CampoDePasarela | null;
  /** Null = la pasarela no lo usa y el campo no se pinta. */
  integritySecret: CampoDePasarela | null;
}

const CAMPOS_GENERICOS: CamposDePasarela = {
  publicKey: { label: "Llave publica", placeholder: "pub_test_..." },
  privateKey: { label: "Llave privada", placeholder: "prv_test_..." },
  webhookSecret: { label: "Secreto del webhook", placeholder: "Opcional segun la pasarela" },
  integritySecret: null,
};

/**
 * Cada pasarela llama distinto a lo mismo, y confundirlas cuesta un pago.
 *
 * Wompi tiene cuatro valores y dos de ellos se llaman "secreto": el de eventos
 * (firma los avisos que nos manda) y el de integridad (firma el checkout que
 * le mandamos). Bold solo tiene dos llaves: la de identidad, que viaja en el
 * link de pago, y la secreta, que ademas firma sus avisos; por eso no pide
 * secreto de webhook aparte.
 */
export function camposDePasarela(provider: PaymentProviderId): CamposDePasarela {
  switch (provider) {
    case "WOMPI":
      return {
        publicKey: { label: "Llave publica", placeholder: "pub_test_..." },
        privateKey: { label: "Llave privada", placeholder: "prv_test_..." },
        webhookSecret: {
          label: "Secreto de eventos",
          placeholder: "test_events_...",
          ayuda: "En Wompi: Desarrolladores → Secreto de eventos. Firma los avisos de pago.",
        },
        integritySecret: {
          label: "Secreto de integridad",
          placeholder: "test_integrity_...",
          ayuda: "En Wompi: Desarrolladores → Secreto de integridad. Es distinto al secreto de eventos.",
        },
      };
    case "BOLD":
      return {
        publicKey: {
          label: "Llave de identidad",
          placeholder: "Llave de identidad de Bold",
          ayuda: "Es la llave publica de Bold: viaja en el link de pago.",
        },
        privateKey: {
          label: "Llave secreta",
          placeholder: "Llave secreta de Bold",
          ayuda: "Bold firma los avisos de pago con esta misma llave: no hace falta un secreto aparte.",
        },
        webhookSecret: null,
        integritySecret: null,
      };
    default:
      return CAMPOS_GENERICOS;
  }
}
