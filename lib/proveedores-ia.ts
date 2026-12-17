/**
 * Los proveedores de IA que se pueden conectar con un clic.
 *
 * Todos hablan el protocolo de OpenAI (chat completions con herramientas),
 * que es lo que mezzi usa por debajo. La direccion va SIN el /v1: la
 * libreria del backend se lo pone sola.
 *
 * El modelo es una sugerencia que funciona con las herramientas del agente; el
 * negocio lo puede cambiar por cualquier otro de ese proveedor.
 */
export const PROVEEDORES_IA = [
  {
    id: "openai",
    nombre: "OpenAI",
    baseUrl: "https://api.openai.com",
    modelo: "gpt-4.1-mini",
    llaves: "https://platform.openai.com/api-keys",
    nota: "La llave empieza por sk-.",
  },
  {
    id: "openrouter",
    nombre: "OpenRouter",
    baseUrl: "https://openrouter.ai/api",
    modelo: "openai/gpt-4.1-mini",
    llaves: "https://openrouter.ai/keys",
    nota: "Una sola llave para cientos de modelos de distintas empresas.",
  },
  {
    id: "groq",
    nombre: "Groq",
    baseUrl: "https://api.groq.com/openai",
    modelo: "llama-3.3-70b-versatile",
    llaves: "https://console.groq.com/keys",
    nota: "Modelos abiertos y muy rapidos.",
  },
  {
    id: "deepseek",
    nombre: "DeepSeek",
    baseUrl: "https://api.deepseek.com",
    modelo: "deepseek-chat",
    llaves: "https://platform.deepseek.com/api_keys",
    nota: "Economico, bueno en espanol.",
  },
  {
    id: "propio",
    nombre: "Mi propio servidor",
    baseUrl: "",
    modelo: "",
    llaves: null,
    nota: "Ollama, vLLM o cualquier servidor compatible con OpenAI, con https.",
  },
] as const;

export type ProveedorIa = (typeof PROVEEDORES_IA)[number];

export function proveedorPorId(id: string | null | undefined): ProveedorIa | null {
  return PROVEEDORES_IA.find((p) => p.id === id) ?? null;
}

/** Que proveedor es una direccion ya guardada, para nombrarlo en pantalla. */
export function proveedorDeDireccion(baseUrl: string): ProveedorIa | null {
  const limpia = baseUrl.replace(/\/+$/, "").toLowerCase();
  return PROVEEDORES_IA.find((p) => p.baseUrl && limpia.startsWith(p.baseUrl.toLowerCase())) ?? null;
}
