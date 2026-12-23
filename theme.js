// Theme state + the ink spill that switches it.
(function () {
  const root = document.documentElement;
  try {
    const stored = localStorage.getItem("theme");
    if (stored) root.setAttribute("data-theme", stored);
  } catch (e) {}

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const sysDark = matchMedia("(prefers-color-scheme: dark)");
  let busy = false;

  function effective() {
    return root.getAttribute("data-theme") || (sysDark.matches ? "dark" : "light");
  }

  function updateButton() {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    const dark = effective() === "dark";
    btn.querySelector(".label").textContent = dark ? "mop it up" : "spill the ink";
    btn.setAttribute("aria-label", dark ? "Mop up the ink (switch to light mode)" : "Spill the ink (switch to dark mode)");
  }

  function apply(next) {
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    updateButton();
  }

  // Lumpy puddle outlines. Same vertex count each time so clip-path can tween.
  function puddles(cx, cy) {
    const N = 260;
    const far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 1.55;
    const fingers = Array.from({ length: 14 }, (_, i) => ({ f: 2 + i, p: Math.random() * 6.28, a: 0.26 / (1 + i * 0.4) }));
    const outline = (t, step) => {
      const pts = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        let lump = 1;
        for (const g of fingers) lump += Math.sin(a * g.f + g.p + step * 0.25) * g.a;
        const r = far * t * (lump < 0.8 ? 0.8 - (0.8 - lump) * 0.15 : lump);
        pts.push(`${(cx + Math.cos(a) * r).toFixed(1)}px ${(cy + Math.sin(a) * r).toFixed(1)}px`);
      }
      pts.push(pts[0]);
      return pts.join(",");
    };
    const steps = [0, 0.09, 0.3, 0.62, 1];
    return {
      puddle: steps.map((t, i) => `polygon(${outline(t, i)})`),
      // black ink runs ahead; the new page shows up in its wake
      rim: steps.map((t, i) => `polygon(evenodd,${outline(t * 1.3 + (t && 0.03), i + 1)},${outline(t, i)})`),
    };
  }

  window.toggleTheme = async function () {
    if (busy) return;
    const next = effective() === "dark" ? "light" : "dark";
    if (calm.matches || !document.startViewTransition) return apply(next);

    busy = true;
    const btn = document.getElementById("theme-toggle");
    const flood = document.createElement("div");
    flood.id = "flood";
    const box = btn.querySelector("svg").getBoundingClientRect();
    try {
      if (next === "dark") {
        btn.classList.add("tipped");
        await new Promise((r) => setTimeout(r, 280));
      } else {
        root.classList.add("mopping");
      }
      const vt = document.startViewTransition(() => { apply(next); document.body.append(flood); });
      await vt.ready;
      const shapes = puddles(box.right, box.bottom - 8);
      const spilling = next === "dark";
      const pour = (frames, pseudoElement) => root.animate(
        { clipPath: spilling ? frames : frames.reverse() },
        {
          duration: 1300,
          easing: spilling ? "cubic-bezier(.3,.1,.4,1)" : "cubic-bezier(.5,0,.7,.6)",
          fill: "both",
          pseudoElement,
        }
      );
      pour(shapes.puddle, spilling ? "::view-transition-new(root)" : "::view-transition-old(root)");
      pour(shapes.rim, "::view-transition-new(flood)").finished.then(() => flood.remove(), () => {});
      await vt.finished;
    } catch (e) {
      if (effective() !== next) apply(next);
    } finally {
      flood.remove();
      btn.classList.remove("tipped");
      root.classList.remove("mopping");
      busy = false;
    }
  };

  document.addEventListener("DOMContentLoaded", updateButton);
  sysDark.addEventListener("change", updateButton);
})();
