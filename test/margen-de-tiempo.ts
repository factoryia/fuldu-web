import { configure } from "@testing-library/react";

/**
 * Mas margen de tiempo para las pruebas.
 *
 * Con el servidor de dev de otro proyecto, un build o el backend corriendo al
 * mismo tiempo, la maquina se satura y pruebas que pasan solas se pasan de
 * tiempo (waitFor de 1 s, 5 s por prueba) y frenan el push: Prioridades,
 * Seguimiento de agentes, el formulario de Google, variantes... cada una
 * distinta en cada intento. Una prueba que falla de verdad sigue fallando;
 * solo deja de fallar por lenta.
 */
configure({ asyncUtilTimeout: 5_000 });
