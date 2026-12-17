/**
 * Tokeniza una tarjeta en Wompi desde el navegador.
 *
 * Usa la llave PUBLICA: el PAN no pasa por nuestro servidor. El token (tok_...)
 * es lo que luego enviamos al backend para crear la fuente de pago.
 */
export async function tokenizarTarjetaWompi(input: {
  publicKey: string;
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  cardHolder: string;
}): Promise<{ token: string; brand: string | null; lastFour: string | null }> {
  const base = input.publicKey.startsWith("pub_prod")
    ? "https://production.wompi.co/v1"
    : "https://sandbox.wompi.co/v1";

  const number = input.number.replace(/\s+/g, "");
  const expMonth = input.expMonth.padStart(2, "0");
  const expYear = input.expYear.length === 4 ? input.expYear.slice(-2) : input.expYear;

  const res = await fetch(`${base}/tokens/cards`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.publicKey}`,
    },
    body: JSON.stringify({
      number,
      cvc: input.cvc,
      exp_month: expMonth,
      exp_year: expYear,
      card_holder: input.cardHolder.trim(),
    }),
  });

  const body = (await res.json().catch(() => ({}))) as {
    data?: { id?: string; brand?: string; last_four?: string };
    error?: { reason?: string; type?: string };
    message?: string;
  };

  if (!res.ok || !body.data?.id) {
    const motivo =
      body.error?.reason ||
      body.message ||
      "No se pudo tokenizar la tarjeta. Revisa los datos e intenta de nuevo.";
    throw new Error(motivo);
  }

  return {
    token: body.data.id,
    brand: body.data.brand ?? null,
    lastFour: body.data.last_four ?? null,
  };
}
