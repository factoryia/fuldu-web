import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OtpInput } from "./otp-input";

afterEach(cleanup);

function hiddenValue(container: HTMLElement) {
  return (container.querySelector('input[type="hidden"]') as HTMLInputElement | null)?.value ?? "";
}

describe("OtpInput", () => {
  it("reparte un pegado entre las seis casillas", () => {
    const { container } = render(<OtpInput />);
    fireEvent.paste(screen.getByLabelText(/Digito 1 de 6/i), {
      clipboardData: { getData: () => "847 291" },
    });

    expect(hiddenValue(container)).toBe("847291");
    expect((screen.getByLabelText(/Digito 3 de 6/i) as HTMLInputElement).value).toBe("7");
    expect((screen.getByLabelText(/Digito 4 de 6/i) as HTMLInputElement).value).toBe("2");
  });

  it("avisa al llenar las seis, cuando el hidden ya lleva el codigo", async () => {
    const onComplete = vi.fn();
    const { container } = render(<OtpInput onComplete={onComplete} />);

    fireEvent.paste(screen.getByLabelText(/Digito 1 de 6/i), {
      clipboardData: { getData: () => "123456" },
    });

    await waitFor(() => expect(onComplete).toHaveBeenCalledWith("123456"));
    expect(hiddenValue(container)).toBe("123456");
  });
});
