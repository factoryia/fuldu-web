import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageContainer } from "./page-container";

describe("PageContainer", () => {
  // En el panel de superadministrador el scroll es del `main`. Con `contain`,
  // Chrome no le pasa la rueda y la lista de negocios no baja.
  it.each([{}, { narrow: true }, { content: true }])("deja pasar el scroll al contenedor (%o)", (props) => {
    const { container } = render(<PageContainer {...props}>hola</PageContainer>);
    expect(container.innerHTML).toContain("overflow-y-auto");
    expect(container.innerHTML).not.toContain("overscroll");
  });
});
