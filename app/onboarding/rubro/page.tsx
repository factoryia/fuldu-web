import { redirect } from "next/navigation";

import { getSetup } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import { OnboardingScreen } from "@/components/onboarding/onboarding-screen";
import { CategoryForm } from "./category-form";

export const metadata = { title: "A que te dedicas" };

export default async function CategoryStep() {
  const setup = await withValidSession(getSetup);
  // Solo al crear la cuenta: despues los modulos los habilita el super admin.
  if (setup.completed) redirect("/inicio");

  return (
    <OnboardingScreen
      step="rubro"
      title="A que se dedica tu negocio?"
      lead="Segun el rubro activamos los modulos que te sirven y escondemos los que no."
      width="720px"
    >
      <CategoryForm setup={setup} />
    </OnboardingScreen>
  );
}
