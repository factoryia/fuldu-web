/* Cambio de tema y aparicion suave al bajar. */
document.querySelector(".tema").addEventListener("click", function () {
  var oscuro = document.documentElement.classList.toggle("dark");
  try { localStorage.setItem("theme", oscuro ? "dark" : "light"); } catch (e) {}
});

/* Sin JavaScript todo se ve: la clase que esconde se pone aqui. */
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  var vista = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("visto"); vista.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".revela").forEach(function (el) { el.classList.add("espera"); vista.observe(el); });
}
