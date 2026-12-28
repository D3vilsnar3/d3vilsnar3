/* ============================================================================
   Custom pointer: a large ring with a centre dot, no trail.
   Drawn in the theme text colour with a background-colour halo, so it stays
   visible on the dark theme, the light theme and over images.
   The ring grows over links/buttons and shrinks on press.
   Desktop/fine-pointer only; skipped on prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";
    if (!window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) return;

  var root = document.documentElement;

  var ring = document.createElement("div");
  ring.id = "cursorRing";
  ring.setAttribute("aria-hidden", "true");
  var dot = document.createElement("div");
  dot.id = "cursorDot";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(ring);
  document.body.appendChild(dot);

  var shown = false;
  var HOVER = "a,button,[role=button],input,textarea,select,label,.sys-card,.sys-entry,.fidget";

  // Position is set straight from the event (no animation loop), so the
  // pointer can never get stuck or lag behind.
  function place(x, y) {
    var t = "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
    ring.style.transform = t;
    dot.style.transform = t;
  }
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    place(e.clientX, e.clientY);
    if (!shown) { shown = true; root.classList.add("has-custom-cursor", "cursor-on"); }
    var hot = e.target.closest && e.target.closest(HOVER);
    root.classList.toggle("cursor-hot", !!hot);
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () { root.classList.remove("cursor-on", "has-custom-cursor"); shown = false; });
  window.addEventListener("blur", function () { root.classList.remove("cursor-on", "has-custom-cursor"); shown = false; });
  window.addEventListener("pointerdown", function () { root.classList.add("cursor-down"); });
  window.addEventListener("pointerup", function () { root.classList.remove("cursor-down"); });
})();
