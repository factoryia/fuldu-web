import type { ReactNode } from "react";

import { AuthScreen } from "@/components/auth/auth-screen";
import { OnboardingSteps, type StepSlug } from "./onboarding-steps";
import { SalirDelRegistro } from "./salir-del-registro";

/**
 * Marco de los pasos del asistente.
 *
 * Reutiliza la misma card que las pantallas de acceso a proposito: quien acaba
 * de registrarse viene de ahi, y cambiarle el lenguaje visual justo despues de
 * crear la cuenta se siente como haber aterrizado en otro producto.
 */
export function OnboardingScreen({
  step,
  title,
  lead,
  children,
  width = "640px",
}: {
  step: StepSlug;
  title: string;
  lead: ReactNode;
  children: ReactNode;
  width?: string;
}) {
  return (
    <AuthScreen
      width={width}
      title={title}
      lead={lead}
      notice={<OnboardingSteps current={step} />}
      footer={
        // Siempre hay por donde irse: lo guardado se queda para cuando vuelva.
        <>
          Prefieres terminar despues? <SalirDelRegistro /> · tu avance queda guardado.
        </>
      }
    >
      {children}
    </AuthScreen>
  );
}
