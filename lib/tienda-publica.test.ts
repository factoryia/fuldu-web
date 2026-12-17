import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  getStorefront: vi.fn(),
  listSiteProjects: vi.fn(),
  listSiteMessages: vi.fn(),
}));

import { getStorefront, listSiteMessages, listSiteProjects } from "@/lib/api";
import { resolverEnlaceTienda } from "@/lib/tienda-publica";

const getStorefrontMock = vi.mocked(getStorefront);
const listSiteProjectsMock = vi.mocked(listSiteProjects);
const listSiteMessagesMock = vi.mocked(listSiteMessages);

describe("resolverEnlaceTienda", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.mezzi.app";
  });

  it("usa siteUrl del storefront cuando existe", async () => {
    getStorefrontMock.mockResolvedValue({
      siteUrl: "https://3000-itfprf6wnp9mjjtvuenon.e2b.app/",
    } as Awaited<ReturnType<typeof getStorefront>>);

    await expect(resolverEnlaceTienda("b1", "zyntek-sas")).resolves.toBe(
      "https://3000-itfprf6wnp9mjjtvuenon.e2b.app",
    );
    expect(listSiteProjectsMock).not.toHaveBeenCalled();
  });

  it("si no hay siteUrl, toma la ultima sandbox de Sitios", async () => {
    getStorefrontMock.mockResolvedValue({ siteUrl: null } as Awaited<ReturnType<typeof getStorefront>>);
    listSiteProjectsMock.mockResolvedValue([{ id: "p1" }] as Awaited<ReturnType<typeof listSiteProjects>>);
    listSiteMessagesMock.mockResolvedValue([
      { fragment: null },
      { fragment: { sandboxUrl: "https://3000-viejo.e2b.app" } },
      { fragment: { sandboxUrl: "https://3000-itfprf6wnp9mjjtvuenon.e2b.app" } },
    ] as Awaited<ReturnType<typeof listSiteMessages>>);

    await expect(resolverEnlaceTienda("b1", "zyntek-sas")).resolves.toBe(
      "https://3000-itfprf6wnp9mjjtvuenon.e2b.app",
    );
  });

  it("sin sitio de IA cae a /t/<slug>", async () => {
    getStorefrontMock.mockRejectedValue(new Error("404"));
    listSiteProjectsMock.mockRejectedValue(new Error("sin sitios"));

    await expect(resolverEnlaceTienda("b1", "zyntek-sas")).resolves.toBe(
      "https://www.mezzi.app/t/zyntek-sas",
    );
  });
});
