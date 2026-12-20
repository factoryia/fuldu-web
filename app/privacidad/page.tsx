import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = {
  title: "Politica de privacidad",
  description:
    "Que datos trata fuldu, con que finalidad, durante cuanto tiempo y como ejercer tus derechos.",
};

export default function PrivacidadPage() {
  return (
    <LegalPage
      title="Politica de privacidad"
      updated="23 de agosto de 2026"
      intro="Esta politica explica que datos personales trata fuldu, con que finalidad, con quien se comparten y como puedes ejercer tus derechos sobre ellos."
    >
      <h2>1. Quien es el responsable</h2>
      <p>
        El responsable del tratamiento es <strong>Factory AI S.A.S.</strong>, sociedad constituida
        en Colombia con domicilio en Villavicencio, Meta. fuldu es un producto operado por Factory
        AI S.A.S.
      </p>
      <p>
        Para cualquier asunto relacionado con esta politica o con tus datos, escribe a{" "}
        <a href="mailto:privacidad@fuldu.com">privacidad@fuldu.com</a>.
      </p>

      <h2>2. Dos tipos de datos, dos papeles distintos</h2>
      <p>
        fuldu es una herramienta que usan empresas para atender a sus propios clientes. Eso hace
        necesario distinguir dos situaciones:
      </p>
      <ul>
        <li>
          <strong>Datos de nuestros clientes.</strong> Los de las empresas que contratan fuldu y de
          las personas que usan la plataforma (administradores y asesores). Sobre estos datos
          actuamos como responsables.
        </li>
        <li>
          <strong>Datos de los clientes finales.</strong> Los de las personas que escriben por
          WhatsApp a una empresa que usa fuldu. Sobre estos datos actuamos como{" "}
          <strong>encargados del tratamiento</strong>: los tratamos por cuenta y siguiendo las
          instrucciones de la empresa, que es quien decide para que se usan.
        </li>
      </ul>

      <h2>3. Que datos tratamos</h2>

      <h3>De los usuarios de la plataforma</h3>
      <ul>
        <li>Nombre y apellidos.</li>
        <li>Correo electronico.</li>
        <li>Contrasena, guardada siempre cifrada y nunca en texto legible.</li>
        <li>Rol dentro de la cuenta y negocio al que pertenece.</li>
        <li>Datos de la empresa: razon social, sector y datos de contacto.</li>
        <li>Registros tecnicos de acceso, necesarios para la seguridad del servicio.</li>
      </ul>

      <h3>De las conversaciones</h3>
      <ul>
        <li>Numero de telefono y nombre de perfil del cliente final, tal como los entrega WhatsApp.</li>
        <li>Contenido de los mensajes intercambiados, incluidos archivos e imagenes adjuntas.</li>
        <li>Fecha, hora y estado de cada mensaje.</li>
        <li>Asesor al que se asigno cada conversacion.</li>
      </ul>

      <h2>4. De donde salen esos datos</h2>
      <p>
        De dos fuentes: lo que nos facilitas al registrarte y usar la plataforma, y lo que recibimos
        de la <strong>WhatsApp Business Platform de Meta</strong> cuando una empresa conecta su
        cuenta y sus clientes le escriben.
      </p>
      <p>
        Solo recibimos datos de Meta despues de que la empresa titular de la cuenta de WhatsApp
        Business nos autorice expresamente desde su propio portafolio comercial. Esa autorizacion se
        puede retirar en cualquier momento.
      </p>

      <h2>5. Para que los usamos</h2>
      <ul>
        <li>Prestar el servicio: mostrar las conversaciones y permitir responderlas.</li>
        <li>Autenticar a los usuarios y controlar a que informacion accede cada uno.</li>
        <li>Guardar el historial de conversaciones para que la empresa pueda consultarlo.</li>
        <li>
          Generar sugerencias de respuesta cuando la empresa activa esa funcion. La sugerencia
          siempre la revisa una persona antes de enviarse.
        </li>
        <li>Mantener la seguridad del servicio y detectar usos abusivos.</li>
        <li>Cumplir obligaciones legales, contables y fiscales.</li>
      </ul>
      <p>
        <strong>No vendemos datos personales.</strong> No los cedemos a terceros para sus propios
        fines ni los usamos para publicidad, elaboracion de perfiles comerciales o entrenamiento de
        modelos propios.
      </p>

      <h2>6. Base legal</h2>
      <ul>
        <li>
          <strong>Ejecucion del contrato</strong>, para todo lo necesario para prestar el servicio
          que la empresa ha contratado.
        </li>
        <li>
          <strong>Interes legitimo</strong>, para la seguridad de la plataforma y la prevencion del
          fraude.
        </li>
        <li>
          <strong>Consentimiento</strong>, cuando se requiera para funciones que la empresa activa
          voluntariamente.
        </li>
        <li>
          <strong>Obligacion legal</strong>, cuando una norma nos exija conservar o comunicar
          informacion.
        </li>
      </ul>

      <h2>7. Con quien se comparten</h2>
      <p>
        Solo con los proveedores necesarios para que el servicio funcione, y siempre bajo contrato
        de tratamiento de datos:
      </p>
      <ul>
        <li>
          <strong>Meta Platforms, Inc.</strong> — WhatsApp Business Platform, para enviar y recibir
          los mensajes.
        </li>
        <li>
          <strong>Amazon Web Services</strong> — alojamiento de la aplicacion y almacenamiento de
          archivos.
        </li>
        <li>
          <strong>Cockroach Labs</strong> — base de datos gestionada.
        </li>
        <li>
          <strong>OpenAI</strong> — generacion de sugerencias de respuesta, unicamente si la
          empresa activa esa funcion.
        </li>
      </ul>
      <p>
        Algunos de estos proveedores estan ubicados fuera de Colombia. En esos casos las
        transferencias se amparan en las garantias contractuales exigidas por la normativa
        aplicable.
      </p>

      <h2>8. Cuanto tiempo se conservan</h2>
      <ul>
        <li>
          <strong>Cuenta activa:</strong> mientras la empresa mantenga contratado el servicio.
        </li>
        <li>
          <strong>Tras la baja:</strong> los datos se eliminan en un plazo maximo de{" "}
          <strong>90 dias</strong>, salvo los que debamos conservar por obligacion legal.
        </li>
        <li>
          <strong>Registros de acceso:</strong> 12 meses.
        </li>
      </ul>
      <p>
        Puedes solicitar la eliminacion inmediata en cualquier momento siguiendo el procedimiento
        de <a href="/eliminacion-de-datos">eliminacion de datos</a>.
      </p>

      <h2>9. Seguridad</h2>
      <ul>
        <li>Todo el trafico viaja cifrado con TLS.</li>
        <li>Las contrasenas se guardan con funciones de derivacion de clave, nunca en claro.</li>
        <li>
          Los archivos adjuntos se guardan en almacenamiento privado y se sirven mediante enlaces
          temporales que caducan.
        </li>
        <li>
          Cada cuenta accede unicamente a los datos de su propio negocio; el aislamiento se
          comprueba en cada peticion al servidor.
        </li>
        <li>El acceso interno esta limitado al personal que lo necesita para dar soporte.</li>
      </ul>

      <h2>10. Tus derechos</h2>
      <p>
        Puedes solicitar acceso, rectificacion, actualizacion, supresion, oposicion, limitacion y
        portabilidad de tus datos, asi como revocar el consentimiento prestado. Para ejercerlos
        escribe a <a href="mailto:privacidad@fuldu.com">privacidad@fuldu.com</a> indicando que
        derecho quieres ejercer. Responderemos en los plazos que fija la normativa colombiana de
        proteccion de datos (Ley 1581 de 2012 y normas que la desarrollan).
      </p>
      <p>
        Si eres un cliente final que escribio por WhatsApp a una empresa que usa fuldu, dirigete
        primero a esa empresa, que es quien decide sobre esos datos. Si nos escribes a nosotros,
        trasladaremos tu solicitud a quien corresponda.
      </p>

      <h2>11. Menores de edad</h2>
      <p>
        fuldu es una herramienta profesional y no esta dirigida a menores de edad. No creamos
        cuentas a nombre de menores.
      </p>

      <h2>12. Cambios en esta politica</h2>
      <p>
        Si modificamos esta politica actualizaremos la fecha del encabezado y, cuando el cambio sea
        relevante, avisaremos a las cuentas activas por correo electronico antes de que entre en
        vigor.
      </p>
    </LegalPage>
  );
}
