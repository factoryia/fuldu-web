import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = {
  title: "Eliminacion de datos",
  description:
    "Como solicitar la eliminacion de tus datos en fuldu, que se borra y en que plazo.",
};

export default function EliminacionDeDatosPage() {
  return (
    <LegalPage
      title="Eliminacion de datos"
      updated="23 de agosto de 2026"
      intro="Puedes pedir que eliminemos tus datos en cualquier momento. Aqui esta el procedimiento, que se borra exactamente y en que plazo."
    >
      <h2>Si tienes una cuenta en fuldu</h2>
      <p>Tienes dos formas de hacerlo:</p>

      <h3>Desde la plataforma</h3>
      <p>
        Entra con tu usuario y ve a la configuracion de tu cuenta. El administrador del negocio
        puede eliminar usuarios de su equipo y solicitar la baja completa de la cuenta.
      </p>

      <h3>Por correo</h3>
      <p>
        Escribe a <a href="mailto:privacidad@fuldu.com">privacidad@fuldu.com</a> desde la direccion
        de correo asociada a tu cuenta, indicando:
      </p>
      <ul>
        <li>Que solicitas la eliminacion de tus datos.</li>
        <li>El nombre del negocio o la cuenta.</li>
        <li>Si quieres borrar solo tu usuario o toda la cuenta del negocio.</li>
      </ul>
      <p>
        Confirmamos la recepcion en un plazo maximo de <strong>2 dias habiles</strong> y
        completamos la eliminacion en un plazo maximo de <strong>30 dias</strong>.
      </p>

      <h2>Si escribiste por WhatsApp a una empresa que usa fuldu</h2>
      <p>
        En ese caso tus datos pertenecen a esa empresa, que es quien decide sobre ellos; nosotros
        solo los guardamos por cuenta suya. Lo mas rapido es dirigirte directamente a ella.
      </p>
      <p>
        Si prefieres escribirnos a nosotros, hazlo a{" "}
        <a href="mailto:privacidad@fuldu.com">privacidad@fuldu.com</a> indicando el numero de
        telefono desde el que escribiste y el nombre de la empresa. Trasladaremos la solicitud a esa
        empresa y te confirmaremos cuando este resuelta.
      </p>

      <h2>Que se elimina</h2>
      <ul>
        <li>Tu usuario, nombre, correo y contrasena.</li>
        <li>Los datos del negocio asociados a la cuenta.</li>
        <li>Las conversaciones y mensajes guardados, incluidos los archivos adjuntos.</li>
        <li>La conexion con tu cuenta de WhatsApp Business.</li>
      </ul>

      <h2>Que no se elimina de inmediato</h2>
      <p>Hay informacion que estamos obligados a conservar durante un tiempo:</p>
      <ul>
        <li>
          <strong>Facturacion y contabilidad:</strong> se conservan durante el plazo que exige la
          normativa fiscal colombiana.
        </li>
        <li>
          <strong>Registros de seguridad:</strong> hasta 12 meses, para poder investigar incidentes.
        </li>
        <li>
          <strong>Copias de respaldo:</strong> los datos pueden permanecer en copias cifradas hasta
          un maximo de <strong>90 dias</strong>, tras los cuales se sobrescriben.
        </li>
      </ul>
      <p>Esa informacion no se usa para ninguna otra finalidad mientras se conserva.</p>

      <h2>Revocar el acceso a WhatsApp</h2>
      <p>
        Con independencia de lo anterior, puedes retirar en cualquier momento el permiso que
        concediste a fuldu sobre tu cuenta de WhatsApp Business. Se hace desde la configuracion de
        tu portafolio comercial en Meta Business Suite, en la seccion de aplicaciones conectadas. Al
        retirarlo, fuldu deja de poder enviar y recibir mensajes de ese numero de inmediato.
      </p>

      <h2>Contacto</h2>
      <p>
        Para cualquier solicitud relacionada con tus datos:{" "}
        <a href="mailto:privacidad@fuldu.com">privacidad@fuldu.com</a>.
      </p>
    </LegalPage>
  );
}
