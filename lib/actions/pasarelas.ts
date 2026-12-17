"use server";

import { revalidatePath } from "next/cache";

import { BackendError, disconnectPaymentProvider, savePaymentProvider } from "@/lib/api";
import { camposDePasarela, type PaymentEnvironment, type PaymentProviderId } from "@/lib/admin/pasarelas";

export interface PasarelaState {
  error?: string;
  savedAt?: number;
}

function revalidar() {
  revalidatePath("/admin/ajustes/pagos");
  revalidatePath("/admin/integraciones");
}

export async function guardarPasarelaAction(
  businessId: string,
  provider: PaymentProviderId,
  _prev: PasarelaState,
  formData: FormData,
): Promise<PasarelaState> {
  const publicKey = String(formData.get("publicKey") ?? "").trim();
  const privateKey = String(formData.get("privateKey") ?? "").trim();
  const webhookSecret = String(formData.get("webhookSecret") ?? "").trim();
  const integritySecret = String(formData.get("integritySecret") ?? "").trim();
  const environment = String(formData.get("environment") ?? "TEST") as PaymentEnvironment;
  const campos = camposDePasarela(provider);

  if (publicKey === "") {
    return { error: `${campos.publicKey.label} es obligatoria` };
  }

  const yaTeniaPrivada = String(formData.get("privateKeySet") ?? "") === "1";
  if (!yaTeniaPrivada && privateKey === "") {
    return { error: `${campos.privateKey.label} es obligatoria` };
  }

  try {
    await savePaymentProvider(businessId, provider, {
      enabled: true,
      environment,
      publicKey,
      privateKey: privateKey === "" ? undefined : privateKey,
      webhookSecret: webhookSecret === "" ? undefined : webhookSecret,
      integritySecret: integritySecret === "" ? undefined : integritySecret,
    });
    revalidar();
    return { savedAt: Date.now() };
  } catch (e) {
    const msg = e instanceof BackendError ? e.message : "No se pudo guardar la pasarela";
    return { error: msg };
  }
}

export async function desconectarPasarelaAction(
  businessId: string,
  provider: PaymentProviderId,
): Promise<PasarelaState> {
  try {
    await disconnectPaymentProvider(businessId, provider);
    revalidar();
    return { savedAt: Date.now() };
  } catch (e) {
    const msg = e instanceof BackendError ? e.message : "No se pudo desconectar";
    return { error: msg };
  }
}
