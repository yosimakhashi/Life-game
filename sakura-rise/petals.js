// Rising embers in the background (Doomsday look; was falling sakura petals) (skipped when reduced motion is preferred).
(() => {
  const make = () => {
    const box = document.querySelector(".petals");
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let i = 0; i < 18; i++) {
      const p = document.createElement("i");
      const size = 8 + Math.random() * 10;
      p.style.left = Math.random() * 100 + "vw";
      p.style.width = size + "px";
      p.style.height = size * .7 + "px";
      p.style.animationDuration = 9 + Math.random() * 10 + "s";
      p.style.animationDelay = -Math.random() * 18 + "s";
      p.style.opacity = .25 + Math.random() * .45;
      p.style.setProperty("--drift", (Math.random() * 160 - 60) + "px");
      box.appendChild(p);
    }
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", make) : make();
})();
