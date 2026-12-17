/**
 * Lo que la demo de Sitios muestra en el iframe: hace las veces del sandbox de
 * E2B con una landing de prueba, sin red. En produccion no existe.
 */
export function GET() {
  if (process.env.NODE_ENV === "production")
    return new Response("Not found", { status: 404 });
  return new Response(HTML, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

const HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Panadería La Espiga</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { font-family: system-ui, sans-serif; color: #2b1d10; background: #fffaf2; }
  .franja { background: #2b1d10; color: #fdebd0; font-size: 13px; text-align: center; padding: 8px; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 20px 40px; }
  header b { font-size: 20px; }
  nav a { margin-left: 24px; color: inherit; text-decoration: none; font-size: 14px; }
  .hero { padding: 80px 40px; text-align: center; background: linear-gradient(#fdebd0, #fffaf2); }
  .hero p { text-transform: uppercase; letter-spacing: .2em; font-size: 12px; color: #a0612b; }
  .hero h1 { font-size: 48px; margin: 12px auto 16px; max-width: 720px; line-height: 1.1; }
  .hero a { display: inline-block; margin-top: 12px; background: #2b1d10; color: #fff; padding: 12px 22px; border-radius: 999px; text-decoration: none; }
  .productos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 48px 40px; }
  .producto { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  .producto div { height: 120px; border-radius: 12px; background: #f3dfc1; margin-bottom: 14px; }
  .wa { position: fixed; right: 24px; bottom: 24px; background: #22c55e; color: #fff; padding: 12px 18px; border-radius: 999px; font-weight: 600; }
</style>
</head>
<body>
  <div class="franja">Abiertos de lunes a sábado, 6:00 a. m. – 8:00 p. m.</div>
  <header><b>La Espiga</b><nav><a href="#">Productos</a><a href="#">Horario</a><a href="#">Ubicación</a></nav></header>
  <section class="hero">
    <p>Desde 1987</p>
    <h1>Pan recién horneado, todos los días</h1>
    <a href="#">Ver productos</a>
  </section>
  <section class="productos">
    <article class="producto"><div></div><b>Pan de bono</b><p>$2.500</p></article>
    <article class="producto"><div></div><b>Croissant</b><p>$4.800</p></article>
    <article class="producto"><div></div><b>Pan campesino</b><p>$9.000</p></article>
  </section>
  <span class="wa">WhatsApp</span>
</body>
</html>`;
