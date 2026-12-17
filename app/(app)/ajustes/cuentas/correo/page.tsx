import { redirect } from "next/navigation";

/** El correo ya no es una cuenta-canal: vive en Complementos. */
export default function CorreoCuentasRedirect() {
  redirect("/ajustes/complementos/correo");
}
