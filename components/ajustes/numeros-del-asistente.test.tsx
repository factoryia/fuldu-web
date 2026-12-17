import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AssistantChannel } from "@/types";

// Las acciones de servidor no existen en jsdom: se sustituyen por dobles.
const autorizar = vi.fn();
const cambiarEstado = vi.fn();
const quitar = vi.fn();
vi.mock("@/lib/actions/asistente-canales", () => ({
  autorizarNumero: (...args: unknown[]) => autorizar(...args),
  cambiarEstadoDelNumero: (...args: unknown[]) => cambiarEstado(...args),
  quitarNumero: (...args: unknown[]) => quitar(...args),
}));

// El aviso flotante vive fuera de este arbol —lo pinta el Toaster del layout—,
// asi que se espia en su origen.
const avisos: string[] = [];
vi.mock("@/lib/toast", () => ({
  toast: (mensaje: string) => avisos.push(mensaje),
}));

const { NumerosDelAsistente } = await import("./numeros-del-asistente");

afterEach(() => {
  cleanup();
  autorizar.mockReset();
  cambiarEstado.mockReset();
  quitar.mockReset();
  avisos.length = 0;
});

const ACTIVO: AssistantChannel = {
  id: "c1",
  phone: "+573001234567",
  label: "Mauricio",
  enabled: true,
};
const SUSPENDIDO: AssistantChannel = {
  id: "c2",
  phone: "+573009998877",
  label: "Socio",
  enabled: false,
};

const NEGOCIO = "b1";

/** Escribe el numero y pulsa Autorizar, eligiendo pais si hace falta. */
function autorizarEnPantalla(numero: string, codigoIso?: string) {
  if (codigoIso) {
    fireEvent.change(screen.getByLabelText("Codigo de pais"), {
      target: { value: codigoIso },
    });
  }
  fireEvent.change(screen.getByLabelText("Numero de WhatsApp"), {
    target: { value: numero },
  });
  fireEvent.click(screen.getByRole("button", { name: /Autorizar numero/ }));
}

/**
 * El indicativo lo pone el selector, no el usuario.
 *
 * Es el fallo que se encontro probando: se autorizaba "3101234567", WhatsApp
 * entregaba "573101234567", y no coincidian. El asistente no contestaba y no
 * habia error en ningun sitio —le respondia el agente de atencion, como a un
 * cliente cualquiera—.
 */
describe("codigo de pais", () => {
  it("Colombia: manda el numero con +57 delante", async () => {
    autorizar.mockResolvedValue({ canal: { ...ACTIVO, phone: "+573101234567" } });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);
    autorizarEnPantalla("3101234567");

    await waitFor(() =>
      expect(autorizar).toHaveBeenCalledWith(NEGOCIO, "+573101234567", ""),
    );
  });

  it("Austria: el indicativo sale del selector, no esta escrito en el codigo", async () => {
    autorizar.mockResolvedValue({ canal: { ...ACTIVO, phone: "+43660123456" } });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);
    autorizarEnPantalla("660123456", "AT");

    await waitFor(() =>
      expect(autorizar).toHaveBeenCalledWith(NEGOCIO, "+43660123456", ""),
    );
  });

  it("Colombia viene elegido y se ve cual es antes de escribir nada", () => {
    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);

    const selector = screen.getByLabelText("Codigo de pais") as HTMLSelectElement;
    expect(selector.value).toBe("CO");
    expect(screen.getByRole("option", { name: "Colombia (+57)" })).toBeTruthy();
    // Y hay de donde elegir: no es un campo fijo disfrazado de selector.
    expect(screen.getByRole("option", { name: "Austria (+43)" })).toBeTruthy();
    expect(selector.querySelectorAll("option").length).toBeGreaterThan(150);
  });

  it("ensena lo que va a guardar antes de pulsar", () => {
    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);
    fireEvent.change(screen.getByLabelText("Numero de WhatsApp"), {
      target: { value: "3101234567" },
    });

    // Sin esto, equivocarse de numero es un fallo mudo: no hay error, el
    // asistente simplemente no contesta nunca.
    expect(screen.getByText("+573101234567")).toBeTruthy();
  });

  it("pegar el numero con indicativo no lo duplica", async () => {
    autorizar.mockResolvedValue({ canal: ACTIVO });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);
    autorizarEnPantalla("+57 310 123 4567");

    // "+57573101234567" tiene catorce digitos, asi que el backend lo aceptaria
    // sin pestanear y el numero guardado no seria el de nadie.
    await waitFor(() =>
      expect(autorizar).toHaveBeenCalledWith(NEGOCIO, "+573101234567", ""),
    );
  });

  it("sin numero no se manda nada", () => {
    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);

    fireEvent.click(screen.getByRole("button", { name: /Autorizar numero/ }));

    expect(autorizar).not.toHaveBeenCalled();
  });

  it("un numero demasiado corto no se manda, y se dice por que", () => {
    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);
    autorizarEnPantalla("310");

    expect(autorizar).not.toHaveBeenCalled();
    expect(screen.getByText(/no\s+parece un numero de WhatsApp/)).toBeTruthy();
  });

  it("al autorizar se limpia el numero pero se conserva el pais", async () => {
    autorizar.mockResolvedValue({ canal: ACTIVO });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[]} />);
    autorizarEnPantalla("660123456", "AT");

    await waitFor(() =>
      expect((screen.getByLabelText("Numero de WhatsApp") as HTMLInputElement).value).toBe(""),
    );
    // Quien autoriza dos numeros suele autorizarlos del mismo pais.
    expect((screen.getByLabelText("Codigo de pais") as HTMLSelectElement).value).toBe("AT");
  });
});

describe("NumerosDelAsistente", () => {
  it("el interruptor dice el estado de cada numero", () => {
    render(
      <NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO, SUSPENDIDO]} />,
    );

    const interruptores = screen.getAllByRole("switch");
    expect(interruptores.length).toBe(2);
    expect(interruptores[0].getAttribute("aria-checked")).toBe("true");
    expect(interruptores[1].getAttribute("aria-checked")).toBe("false");
  });

  it("un numero suspendido sigue en la lista y se ve por que", () => {
    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[SUSPENDIDO]} />);

    // Toda la razon de que exista el interruptor: suspender no es quitar. Si
    // el numero desapareciera de la lista, reactivarlo obligaria a acordarse
    // de el y de quien era.
    expect(screen.getByText("+573009998877")).toBeTruthy();
    expect(screen.getByText("Socio")).toBeTruthy();
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    // Y se puede volver a encender desde ahi mismo, sin reescribirlo.
    expect(
      screen.getByLabelText("Reactivar el asistente para +573009998877"),
    ).toBeTruthy();
  });

  it("pulsarlo suspende y la lista se queda con lo que devolvio el servidor", async () => {
    cambiarEstado.mockResolvedValue({ canal: { ...ACTIVO, enabled: false } });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO]} />);
    fireEvent.click(screen.getByRole("switch"));

    await waitFor(() =>
      expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false"),
    );
    expect(cambiarEstado).toHaveBeenCalledWith(NEGOCIO, "c1", false);
    expect(quitar).not.toHaveBeenCalled();
  });

  it("y pulsar el suspendido lo reactiva", async () => {
    cambiarEstado.mockResolvedValue({ canal: { ...SUSPENDIDO, enabled: true } });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[SUSPENDIDO]} />);
    fireEvent.click(screen.getByRole("switch"));

    await waitFor(() =>
      expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true"),
    );
    expect(cambiarEstado).toHaveBeenCalledWith(NEGOCIO, "c2", true);
  });

  it("si el servidor rechaza el cambio, el interruptor no miente", async () => {
    cambiarEstado.mockResolvedValue({ error: "No tienes permiso para esta accion" });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO]} />);
    fireEvent.click(screen.getByRole("switch"));

    await waitFor(() => expect(screen.getByText(/No tienes permiso/)).toBeTruthy());
    // Pintarlo apagado sin que se guardara dejaria al dueno creyendo que
    // suspendio a alguien que sigue entrando.
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
  });
});

/**
 * Lo que se vio en /ajustes/asistente: el numero se borraba y la pantalla
 * decia que no se habia podido. La causa estaba en el cliente HTTP —leia un
 * cuerpo vacio como JSON— y tiene su prueba en lib/api.test.ts; esto vigila lo
 * que ve el usuario en los dos finales.
 */
describe("quitar un numero", () => {
  function quitarEnPantalla(telefono: string) {
    fireEvent.click(screen.getByLabelText(`Quitar ${telefono}`));
  }

  it("cuando sale bien: desaparece de la lista, con aviso y sin error", async () => {
    quitar.mockResolvedValue({});

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO, SUSPENDIDO]} />);
    quitarEnPantalla("+573001234567");

    await waitFor(() => expect(screen.queryByText("+573001234567")).toBeNull());

    expect(quitar).toHaveBeenCalledWith(NEGOCIO, "c1");
    expect(avisos).toEqual(["Numero quitado. Ya no puede hablar con el asistente."]);
    expect(screen.queryByText(/No se pudo/)).toBeNull();
    // Y no se lleva por delante a los demas.
    expect(screen.getByText("+573009998877")).toBeTruthy();
  });

  it("no hace falta recargar: la fila se va sola", async () => {
    quitar.mockResolvedValue({});

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO]} />);
    quitarEnPantalla("+573001234567");

    await waitFor(() =>
      expect(screen.getByText("Ningun numero autorizado")).toBeTruthy(),
    );
  });

  it("cuando falla de verdad: el numero se queda y se dice por que", async () => {
    quitar.mockResolvedValue({ error: "No tienes permiso para esta accion" });

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO]} />);
    quitarEnPantalla("+573001234567");

    await waitFor(() => expect(screen.getByText(/No tienes permiso/)).toBeTruthy());
    // Quitarlo de la pantalla sin haberlo quitado del backend es el error
    // simetrico al que se arreglo, y seria peor: el numero sigue entrando.
    expect(screen.getByText("+573001234567")).toBeTruthy();
    expect(avisos).toEqual([]);
  });

  it("y se puede reintentar sin recargar", async () => {
    quitar.mockResolvedValueOnce({ error: "No se pudo quitar el numero." });
    quitar.mockResolvedValueOnce({});

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO]} />);
    quitarEnPantalla("+573001234567");
    await waitFor(() => expect(screen.getByText(/No se pudo quitar/)).toBeTruthy());

    quitarEnPantalla("+573001234567");

    await waitFor(() => expect(screen.queryByText("+573001234567")).toBeNull());
    // El error del intento anterior no se queda colgado en pantalla.
    expect(screen.queryByText(/No se pudo quitar/)).toBeNull();
  });

  it("mientras tanto el boton se bloquea, para no mandarlo dos veces", async () => {
    let terminar: (r: { error?: string }) => void = () => {};
    quitar.mockReturnValue(new Promise((resolve) => { terminar = resolve; }));

    render(<NumerosDelAsistente businessId={NEGOCIO} iniciales={[ACTIVO]} />);
    const boton = screen.getByLabelText("Quitar +573001234567");
    fireEvent.click(boton);

    await waitFor(() => expect((boton as HTMLButtonElement).disabled).toBe(true));
    expect(quitar).toHaveBeenCalledTimes(1);

    terminar({});
    await waitFor(() => expect(screen.queryByText("+573001234567")).toBeNull());
  });
});
