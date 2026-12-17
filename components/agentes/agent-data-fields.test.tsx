import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentDataField, DataFieldCatalogEntry, DataFieldSuggestion } from "@/types";
import { claveValida, normalizarClave } from "./claves-de-datos";

// Las acciones son de servidor: aqui se prueba la pantalla, no el viaje al backend.
const agregar = vi.fn();
const sugeridos = vi.fn();
const cambiar = vi.fn();
const ordenar = vi.fn();
const quitar = vi.fn();
vi.mock("@/lib/actions/agent-data-fields", () => ({
  addAgentDataFieldAction: (...a: unknown[]) => agregar(...a),
  addSuggestedDataFieldsAction: (...a: unknown[]) => sugeridos(...a),
  updateAgentDataFieldAction: (...a: unknown[]) => cambiar(...a),
  orderAgentDataFieldsAction: (...a: unknown[]) => ordenar(...a),
  removeAgentDataFieldAction: (...a: unknown[]) => quitar(...a),
}));

const { AgentDataFieldsForm } = await import("./agent-data-fields");

afterEach(() => {
  cleanup();
  [agregar, sugeridos, cambiar, ordenar, quitar].forEach((f) => f.mockReset());
});

const NEGOCIO = "b1";
const AGENTE = "a1";

function dato(parcial: Partial<AgentDataField> & { key: string }): AgentDataField {
  return {
    fieldId: `f-${parcial.key}`,
    label: `Nombre de ${parcial.key}`,
    instructions: null,
    required: true,
    position: 0,
    enabled: true,
    sharedWith: [],
    conversationsWithValues: 0,
    validatedBy: null,
    followUpMessage: null,
    clarificationMessage: null,
    ...parcial,
  };
}

const EDAD = dato({ key: "edad", label: "Edad del cliente", position: 0, validatedBy: "Simular Crea Patrimonio" });
const APORTE = dato({
  key: "aporte_mensual",
  label: "Aporte mensual",
  position: 1,
  required: false,
  sharedWith: ["Inversion"],
  conversationsWithValues: 3,
});

const SUGERIDOS: DataFieldSuggestion[] = [
  { key: "edad", label: "Edad del cliente", instructions: null, required: true, tool: "Simular Crea Patrimonio" },
  { key: "plazo_pedido", label: "Plazo del plan", instructions: null, required: true, tool: "Simular Crea Patrimonio" },
];

const CATALOGO: DataFieldCatalogEntry[] = [
  { fieldId: "f-correo", key: "correo", label: "Correo del cliente", instructions: "El que use para escribir" },
];

function pintar({
  fields = [EDAD, APORTE] as AgentDataField[] | null,
  canEdit = true,
  canCreate = undefined as boolean | undefined,
  canDelete = undefined as boolean | undefined,
  catalog = CATALOGO,
  suggestions = SUGERIDOS,
} = {}) {
  return render(
    <AgentDataFieldsForm
      businessId={NEGOCIO}
      agentId={AGENTE}
      fields={fields}
      catalog={catalog}
      suggestions={suggestions}
      canEdit={canEdit}
      canCreate={canCreate}
      canDelete={canDelete}
    />,
  );
}

/** Las filas de la lista de datos, sin los avisos que van dentro. */
const filas = () => screen.getAllByRole("listitem").filter((li) => li.parentElement?.tagName === "OL");

describe("las claves", () => {
  it("se ensenan como las guarda el servidor", () => {
    expect(normalizarClave("  Edad del Cliente ")).toBe("edad_del_cliente");
    expect(normalizarClave("Numero-de--pedido")).toBe("numero_de_pedido");
    expect(normalizarClave("Año")).toBe("ano");
    expect(claveValida("edad")).toBe(true);
    expect(claveValida("1edad")).toBe(false);
    expect(claveValida("e")).toBe(false);
  });
});

describe("lo que se ensena al cargar", () => {
  it("cada dato en su orden, con obligatorio u opcional y sus avisos", () => {
    pintar();

    const items = filas();
    expect(items[0].textContent).toContain("Edad del cliente");
    expect(items[1].textContent).toContain("Aporte mensual");
    expect(screen.getByText("Obligatorio")).toBeTruthy();
    expect(screen.getByText("Opcional")).toBeTruthy();
    expect(screen.getByText(/Lo valida Simular Crea Patrimonio: anotarlo no basta/)).toBeTruthy();
    expect(screen.getByText(/Tambien lo recopila Inversion: es el mismo dato/)).toBeTruthy();
    expect(screen.getByText(/Anotado en 3 conversaciones: no se puede quitar, solo desactivar/)).toBeTruthy();
  });

  it("lo que tiene valores anotados no ofrece quitarse; lo demas si", () => {
    pintar();
    expect(screen.queryByRole("button", { name: "Quitar Aporte mensual" })).toBeNull();
    expect(screen.getByRole("button", { name: "Quitar Edad del cliente" })).toBeTruthy();
  });

  it("sin datos, dice que el agente atiende como siempre", () => {
    pintar({ fields: [] });
    expect(screen.getByText(/no tiene datos que recopilar: atiende como siempre/)).toBeTruthy();
  });

  it("si no se pudo cargar, no ensena nada que se pueda tocar", () => {
    pintar({ fields: null });
    expect(screen.getByText(/No se pudieron cargar los datos/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Agregar/ })).toBeNull();
  });

  it("sin permisos de los datos se ve pero no se cambia", () => {
    pintar({ canEdit: false });
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Agregar/ })).toBeNull();
    expect(screen.getByText(/no te deja agregar datos/)).toBeTruthy();
  });

  it("modificar, agregar y quitar van cada uno con su permiso (permisos v2)", () => {
    pintar({ canEdit: true, canCreate: false, canDelete: false });
    expect(screen.getAllByRole("button", { name: /Editar/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /^Quitar / })).toBeNull();
    expect(screen.getByText(/no te deja agregar datos/)).toBeTruthy();
  });

  it("con solo quitar no se edita ni se ordena", () => {
    pintar({ canEdit: false, canCreate: false, canDelete: true });
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Bajar / })).toBeNull();
  });
});

describe("al cambiar", () => {
  it("bajar un dato manda el orden nuevo completo y ensena lo que devuelve el servidor", async () => {
    ordenar.mockResolvedValue({ fields: [{ ...APORTE, position: 0 }, { ...EDAD, position: 1 }] });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Bajar Edad del cliente" }));

    await waitFor(() => expect(ordenar).toHaveBeenCalledWith(NEGOCIO, AGENTE, ["f-aporte_mensual", "f-edad"]));
    await waitFor(() => {
      const items = filas();
      expect(items[0].textContent).toContain("Aporte mensual");
    });
  });

  it("desactivar manda el mismo dato con enabled en falso", async () => {
    cambiar.mockResolvedValue({ fields: [{ ...EDAD, enabled: false }, APORTE] });
    pintar();

    fireEvent.click(screen.getAllByRole("button", { name: /Desactivar/ })[0]);

    await waitFor(() =>
      expect(cambiar).toHaveBeenCalledWith(NEGOCIO, AGENTE, "f-edad", {
        label: "Edad del cliente",
        instructions: "",
        required: true,
        enabled: false,
      }),
    );
    expect(await screen.findByText("Desactivado")).toBeTruthy();
  });

  it("si el servidor rechaza, ensena su mensaje tal cual", async () => {
    quitar.mockResolvedValue({ error: "'Edad' tiene datos anotados en 2 conversaciones." });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Quitar Edad del cliente" }));

    expect(await screen.findByText(/tiene datos anotados en 2 conversaciones/)).toBeTruthy();
  });

  it("editar un dato compartido avisa que cambia tambien para el otro agente", () => {
    pintar();
    fireEvent.click(screen.getAllByRole("button", { name: /Editar/ })[1]);
    expect(screen.getByText(/cambian tambien para Inversion/)).toBeTruthy();
    expect(screen.getByText(/la clave no cambia/)).toBeTruthy();
  });

  it("los sugeridos que faltan se agregan de una vez, con su obligatoriedad", async () => {
    sugeridos.mockResolvedValue({ fields: [EDAD, APORTE] });
    pintar();

    expect(screen.getByText(/Simular Crea Patrimonio valida plazo del plan/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Agregar ese dato/ }));

    await waitFor(() =>
      expect(sugeridos).toHaveBeenCalledWith(NEGOCIO, AGENTE, [{ key: "plazo_pedido", required: true }]),
    );
  });
});

describe("agregar un dato", () => {
  it("manda la clave normalizada con su nombre e instrucciones", async () => {
    agregar.mockResolvedValue({ fields: [EDAD, APORTE] });
    pintar({ suggestions: [] });

    fireEvent.click(screen.getByRole("button", { name: /Agregar dato/ }));
    fireEvent.change(screen.getByLabelText("Clave"), { target: { value: "Numero de pedido" } });
    expect(screen.getByText("Se guarda como numero_de_pedido.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Numero de pedido" } });
    fireEvent.change(screen.getByLabelText("Instrucciones para reconocerlo"), {
      target: { value: "El que sale en la factura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));

    await waitFor(() =>
      expect(agregar).toHaveBeenCalledWith(NEGOCIO, AGENTE, {
        key: "numero_de_pedido",
        label: "Numero de pedido",
        instructions: "El que sale en la factura",
        required: true,
      }),
    );
  });

  it("una clave que ya existe en el negocio usa su definicion y no deja escribir otra", async () => {
    agregar.mockResolvedValue({ fields: [EDAD, APORTE] });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: /Agregar dato/ }));
    fireEvent.change(screen.getByLabelText("Clave"), { target: { value: "correo" } });

    expect(screen.getByText(/ya existe en tu negocio como «Correo del cliente»/)).toBeTruthy();
    expect(screen.queryByLabelText("Nombre")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));

    await waitFor(() =>
      expect(agregar).toHaveBeenCalledWith(NEGOCIO, AGENTE, {
        key: "correo",
        label: "",
        instructions: "",
        required: true,
      }),
    );
  });

  it("una clave invalida o que el agente ya tiene no se puede mandar", () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /Agregar dato/ }));
    const boton = () => screen.getByRole("button", { name: "Agregar" }) as HTMLButtonElement;

    fireEvent.change(screen.getByLabelText("Clave"), { target: { value: "1x" } });
    expect(boton().disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Clave"), { target: { value: "edad" } });
    expect(screen.getByText("Este agente ya recopila esa clave.")).toBeTruthy();
    expect(boton().disabled).toBe(true);
  });
});

describe("los mensajes del seguimiento de cada dato", () => {
  it("se ve cual tiene mensaje propio y se avisa del obligatorio que no lo tiene", () => {
    pintar({
      fields: [
        { ...EDAD, followUpMessage: "Que edad tienes?", clarificationMessage: "Me confirmas tu edad?" },
        { ...APORTE, required: true },
      ],
    });

    expect(screen.getByText(/Si falta: «Que edad tienes\?»/)).toBeTruthy();
    expect(screen.getByText(/Si hay que aclararlo: «Me confirmas tu edad\?»/)).toBeTruthy();
    expect(screen.getAllByText(/Sin mensaje propio: si es el primero que falta, sale el seguimiento general/))
      .toHaveLength(1);
  });

  it("un opcional sin mensaje no lleva aviso: nunca se pide en el seguimiento", () => {
    pintar({ fields: [{ ...APORTE }] });
    expect(screen.queryByText(/Sin mensaje propio/)).toBeNull();
  });

  it("al editar se mandan los dos mensajes; vacio quiere decir quitarlo", async () => {
    cambiar.mockResolvedValue({ fields: [EDAD, APORTE] });
    pintar({ fields: [{ ...EDAD, clarificationMessage: "Para quitar" }, APORTE] });

    fireEvent.click(screen.getAllByRole("button", { name: /Editar/ })[0]);
    fireEvent.change(screen.getByLabelText("Mensaje de seguimiento si falta este dato"), {
      target: { value: "Hola {nombre}, que edad tienes?" },
    });
    fireEvent.change(screen.getByLabelText(/Mensaje si ya lo dio y hay que aclararlo/), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar dato" }));

    await waitFor(() =>
      expect(cambiar).toHaveBeenCalledWith(NEGOCIO, AGENTE, "f-edad", {
        label: "Edad del cliente",
        instructions: "",
        required: true,
        enabled: true,
        followUpMessage: "Hola {nombre}, que edad tienes?",
        clarificationMessage: "",
      }),
    );
  });

  it("cuenta los bytes contra el limite del canal y avisa de otras llaves", () => {
    render(
      <AgentDataFieldsForm
        businessId={NEGOCIO}
        agentId={AGENTE}
        fields={[EDAD]}
        catalog={[]}
        suggestions={[]}
        canEdit
        maxBytes={20}
        nameBytes={40}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Editar/ }));
    fireEvent.change(screen.getByLabelText("Mensaje de seguimiento si falta este dato"), {
      target: { value: "Hola {nombre}" },
    });
    expect(screen.getByText(/45 de 20 bytes: no cabe en los canales de este agente/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Mensaje de seguimiento si falta este dato"), {
      target: { value: "Tienes {edad} anos?" },
    });
    expect(screen.getByText(/La unica variable que se puede usar es \{nombre\}/)).toBeTruthy();
  });

  it("desactivar desde la lista no manda los mensajes: el servidor los conserva", async () => {
    cambiar.mockResolvedValue({ fields: [EDAD, APORTE] });
    pintar({ fields: [{ ...EDAD, followUpMessage: "Que edad tienes?" }, APORTE] });

    fireEvent.click(screen.getAllByRole("button", { name: /Desactivar/ })[0]);

    await waitFor(() => expect(cambiar).toHaveBeenCalled());
    const enviado = cambiar.mock.calls[0][3] as Record<string, unknown>;
    expect("followUpMessage" in enviado).toBe(false);
  });
});

describe("lo que el servidor rechazaria", () => {
  it("no deja guardar un mensaje con otra variable", () => {
    pintar();
    fireEvent.click(screen.getAllByRole("button", { name: /Editar/ })[0]);
    fireEvent.change(screen.getByLabelText("Mensaje de seguimiento si falta este dato"), {
      target: { value: "Tienes {edad} anos?" },
    });
    const boton = screen.getByRole("button", { name: "Guardar dato" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    fireEvent.click(boton);
    expect(cambiar).not.toHaveBeenCalled();
  });
});
