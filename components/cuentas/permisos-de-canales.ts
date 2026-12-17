/**
 * Lo que el paquete deja hacer con los canales (permisos v2): conectar uno
 * nuevo (POST_CANALES), cambiar quien contesta (PUT_CANALES) y desconectarlo
 * (DELETE_CANALES). Las pantallas de Cuentas se abren con GET_CANALES; esto
 * solo esconde los botones que el backend rechazaria con 403.
 */
export type PuedeEnCanales = { crear: boolean; cambiar: boolean; quitar: boolean };

/** Sin pasar nada: todo (el dueno, o una prueba que no lo dice). */
export const TODO_EN_CANALES: PuedeEnCanales = { crear: true, cambiar: true, quitar: true };
