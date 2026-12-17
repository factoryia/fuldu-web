import { describe, expect, it } from "vitest";

import {
  descripcionAHtml,
  descripcionParaGuardar,
  enlaceEscrito,
  limpiarDescripcion,
} from "./descripcion-producto";

/**
 * La descripcion de un producto: lo que deja pasar la limpieza y como se leen
 * las de antes del editor. La prueba de seguridad no busca cadenas: lee la
 * salida con el parser del navegador (jsdom) y revisa que cada elemento y
 * cada atributo sea de los permitidos.
 */

const PERMITIDAS = new Set(["P", "BR", "STRONG", "EM", "U", "S", "UL", "OL", "LI", "BLOCKQUOTE", "A"]);

function soloLoPermitido(html: string) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  for (const el of Array.from(doc.body.querySelectorAll("*"))) {
    expect(PERMITIDAS.has(el.tagName), `etiqueta ${el.tagName} en ${html}`).toBe(true);
    for (const atributo of Array.from(el.attributes)) {
      if (el.tagName === "A") {
        expect(["href", "target", "rel"]).toContain(atributo.name);
      } else {
        expect(atributo.name, `atributo ${atributo.name} en ${html}`).toBe("style");
        expect(atributo.value).toMatch(/^text-align: (left|center|right)$/);
      }
    }
    if (el.tagName === "A") expect(el.getAttribute("href")).toMatch(/^(https?:\/\/|mailto:)/i);
  }
}

describe("limpiarDescripcion: el formato del editor", () => {
  it("deja negrita, cursiva, subrayado, tachado y sus combinaciones", () => {
    expect(limpiarDescripcion("<p><strong><em>Oferta</em></strong> <u>hoy</u> <s>antes</s></p>")).toBe(
      "<p><strong><em>Oferta</em></strong> <u>hoy</u> <s>antes</s></p>",
    );
  });

  it("pasa a una sola forma lo que escriben los navegadores: b, i, strike, div", () => {
    expect(limpiarDescripcion("<div><b>Uno</b> <i>dos</i> <strike>tres</strike> <del>cuatro</del></div>")).toBe(
      "<p><strong>Uno</strong> <em>dos</em> <s>tres</s> <s>cuatro</s></p>",
    );
  });

  it("deja listas, citas y renglones en blanco", () => {
    const html =
      "<p>Incluye:</p><ul><li>Crema</li><li>Jabon</li></ul><ol><li>Primero</li></ol>" +
      "<blockquote>Lo mejor</blockquote><p><br></p><p>Fin</p>";
    expect(limpiarDescripcion(html)).toBe(html);
  });

  it("de los estilos solo queda la alineacion, en una forma fija", () => {
    expect(limpiarDescripcion('<p style="color: red; text-align: center;">a</p>')).toBe(
      '<p style="text-align: center">a</p>',
    );
    expect(limpiarDescripcion('<div align="right">b</div>')).toBe('<p style="text-align: right">b</p>');
    expect(limpiarDescripcion('<p style="text-align: justify">c</p>')).toBe("<p>c</p>");
    expect(limpiarDescripcion('<strong style="text-align: center">d</strong>')).toBe("<p><strong>d</strong></p>");
  });

  it("los enlaces salen con target y rel fijos", () => {
    expect(limpiarDescripcion('<p><a href="https://tienda.com/x?a=1&amp;b=2" class="x">ver</a></p>')).toBe(
      '<p><a href="https://tienda.com/x?a=1&amp;b=2" target="_blank" rel="noopener noreferrer nofollow">ver</a></p>',
    );
    expect(limpiarDescripcion('<p><a href="mailto:hola@tienda.com">correo</a></p>')).toContain(
      'href="mailto:hola@tienda.com"',
    );
  });

  it("el texto suelto va en un parrafo y lo que quedo abierto se cierra", () => {
    expect(limpiarDescripcion("Hola <strong>mundo")).toBe("<p>Hola <strong>mundo</strong></p>");
    expect(limpiarDescripcion("<ul><li>uno<li>dos</ul>")).toBe("<ul><li>uno</li><li>dos</li></ul>");
    expect(limpiarDescripcion("</strong>texto</p></ul>")).toBe("<p>texto</p>");
  });

  it("un < que no abre etiqueta es texto", () => {
    expect(limpiarDescripcion("<p>Menos de 5 < 10 y 3 > 2 &amp; AT&T</p>")).toBe(
      "<p>Menos de 5 &lt; 10 y 3 &gt; 2 &amp; AT&amp;T</p>",
    );
  });

  it("limpiar dos veces da lo mismo", () => {
    const html = '<div style="text-align:center"><b>a</b></div><ul><li><i>b</i></li></ul><a href="https://x.co">c</a>';
    const una = limpiarDescripcion(html);
    expect(limpiarDescripcion(una)).toBe(una);
  });

  it("los renglones vacios del principio y del final no cuentan", () => {
    expect(limpiarDescripcion("<p><br></p><p>a</p><p><br></p><p><br></p>")).toBe("<p>a</p>");
    expect(limpiarDescripcion("<p><br></p>")).toBe("");
  });
});

describe("limpiarDescripcion: lo que no entra", () => {
  it("ni imagenes ni su texto alternativo", () => {
    expect(limpiarDescripcion('<p>Foto: <img src="https://x.co/a.png" alt="a"></p>')).toBe("<p>Foto: </p>");
    expect(limpiarDescripcion('<p><img src="data:image/png;base64,AAAA"></p>')).toBe("");
  });

  it("ni scripts, estilos o iframes, con todo y su contenido", () => {
    expect(limpiarDescripcion("<p>a</p><script>alert(1)</script><style>p{}</style><iframe src=x>y</iframe><p>b</p>")).toBe(
      "<p>a</p><p>b</p>",
    );
  });

  it("ni enlaces que no abren una pagina o un correo", () => {
    for (const href of ["javascript:alert(1)", " jav&#x61;script:alert(1)", "java\tscript:alert(1)", "data:text/html,x", "/admin", "#x"]) {
      expect(limpiarDescripcion(`<p><a href="${href}">x</a></p>`), href).toBe("<p>x</p>");
    }
  });

  it.each([
    "<img src=x onerror=alert(1)>",
    "<svg/onload=alert(1)>",
    "<svg><script>alert(1)</script></svg>",
    '<p onclick="alert(1)" style="background:url(javascript:alert(1))">x</p>',
    "<scr<script>ipt>alert(1)</script>",
    "<<script>script>alert(1)</script>",
    "<!--<img src=x onerror=alert(1)>-->",
    '<a href="https://x.co" onmouseover="alert(1)">x</a>',
    '<a href="https://x.co/&quot;onmouseover=&quot;alert(1)">x</a>',
    '<a href=https://x.co/"><script>alert(1)</script>>x</a>',
    '<p title="a>b<img src=x onerror=alert(1)>">x</p>',
    "<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>",
    '<form><button formaction="javascript:alert(1)">x</button></form>',
    "<p>x</p><object data=x></object><embed src=x>",
    "<details open ontoggle=alert(1)>",
    '<a href="jav&#x09;ascript:alert(1)">x</a>',
    "<p style=\"text-align: center; background-image: url('x')\">x</p>",
    '<p id="x" class="y" data-a="z">x</p>',
  ])("XSS: %s", (vector) => {
    const limpio = limpiarDescripcion(vector);
    soloLoPermitido(limpio);
    soloLoPermitido(limpiarDescripcion(limpio));
  });
});

describe("descripcionAHtml: lo guardado, para pintar o editar", () => {
  it("el texto plano de antes del editor queda en un parrafo por renglon", () => {
    expect(descripcionAHtml("Hasta 25 personas\n\nPiscina & BBQ <3")).toBe(
      "<p>Hasta 25 personas</p><p><br></p><p>Piscina &amp; BBQ &lt;3</p>",
    );
  });

  it("el HTML guardado se limpia", () => {
    expect(descripcionAHtml("<p><b>Hola</b></p><img src=x onerror=alert(1)>")).toBe("<p><strong>Hola</strong></p>");
  });

  it("sin descripcion, nada", () => {
    expect(descripcionAHtml(null)).toBe("");
    expect(descripcionAHtml("   ")).toBe("");
  });
});

describe("descripcionParaGuardar", () => {
  it("el editor vacio o con solo espacios es null", () => {
    expect(descripcionParaGuardar("<p><br></p>")).toBeNull();
    expect(descripcionParaGuardar("<p>&nbsp; </p><ul><li><br></li></ul>")).toBeNull();
    expect(descripcionParaGuardar("")).toBeNull();
  });

  it("lo demas viaja limpio", () => {
    expect(descripcionParaGuardar('<p><b>Hola</b><img src="x"></p>')).toBe("<p><strong>Hola</strong></p>");
  });
});

describe("enlaceEscrito: lo que se escribe en el aviso del enlace", () => {
  it("una pagina sin protocolo es https y un correo es mailto", () => {
    expect(enlaceEscrito("tienda.com/ofertas")).toBe("https://tienda.com/ofertas");
    expect(enlaceEscrito(" https://tienda.com ")).toBe("https://tienda.com/");
    expect(enlaceEscrito("hola@tienda.com")).toBe("mailto:hola@tienda.com");
  });

  it("lo que no es pagina ni correo no sirve", () => {
    expect(enlaceEscrito("javascript:alert(1)")).toBeNull();
    expect(enlaceEscrito("hola")).toBeNull();
    expect(enlaceEscrito("https://")).toBeNull();
    expect(enlaceEscrito("")).toBeNull();
  });
});
