// The important engineering drawing this website was scribbled on top of.
// Day: pencil on white paper. Night: a proper blueprint. It was the only copy.
(function () {
  const NS = "http://www.w3.org/2000/svg";

  function blueprint() {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("class", "blueprint");
    s.setAttribute("viewBox", "0 0 1280 1900");
    s.setAttribute("preserveAspectRatio", "xMidYMin slice");
    const P = (d, c = "") => `<path class="${c}" d="${d}"/>`;
    const T = (x, y, t, c = "") => `<text class="${c}" x="${x}" y="${y}">${t}</text>`;
    const C = (x, y, r, c = "") => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
    const dim = (x1, x2, y, t) =>
      P(`M${x1} ${y - 9}v18M${x2} ${y - 9}v18M${x1} ${y}H${x2}M${x1 + 11} ${y - 4}L${x1} ${y}l11 4M${x2 - 11} ${y - 4}L${x2} ${y}l-11 4`, "thin") +
      T((x1 + x2) / 2, y - 7, t, "mid");
    let o = "";

    // Fig. 1: suspension bridge, elevation
    const deck = 760, L = 330, R = 950, top = 440;
    const cable = (x) => top + 12 + (1 - ((x - 640) / 310) ** 2) * 268;
    o += P(`M40 ${deck}H1240M40 ${deck + 18}H1240`);
    for (let x = 40; x < 1240; x += 30) o += P(`M${x} ${deck + 18}L${x + 15} ${deck}L${x + 30} ${deck + 18}`, "thin");
    for (const x of [L, R]) {
      o += P(`M${x - 16} ${deck + 130}L${x - 10} ${top}H${x + 10}L${x + 16} ${deck + 130}M${x - 46} ${deck + 130}H${x + 46}V${deck + 172}H${x - 46}Z`);
      for (let y = top + 24; y < deck - 40; y += 74) o += P(`M${x - 11} ${y}L${x + 12} ${y + 74}M${x + 11} ${y}L${x - 12} ${y + 74}`, "thin");
      o += P(`M${x} ${top - 40}V${deck + 205}`, "axis");
    }
    let main = `M40 ${deck - 14}Q210 ${deck - 90} ${L} ${top + 12}`;
    for (let x = L; x <= R; x += 10) main += `L${x} ${cable(x).toFixed(1)}`;
    o += P(main + `Q1070 ${deck - 90} 1240 ${deck - 14}`);
    for (let x = L + 31; x < R; x += 31) o += P(`M${x} ${cable(x).toFixed(1)}V${deck}`, "thin");
    o += P(`M0 ${deck + 112}q40 -10 80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0`, "thin");
    o += dim(40, L, deck + 232, "86 400") + dim(L, R, deck + 232, "214 000") + dim(R, 1240, deck + 232, "86 400");
    o += T(640, deck + 268, "FIG. 1 — ELEVATION (LOAD-BEARING. DO NOT LOSE.)", "mid");

    // Fig. 2: main bearing
    const bx = 1010, by = 1290;
    for (const r of [150, 138, 92, 84, 34]) o += C(bx, by, r);
    o += C(bx, by, 115, "axis");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      o += C((bx + Math.cos(a) * 115).toFixed(1), (by + Math.sin(a) * 115).toFixed(1), 13);
    }
    o += P(`M${bx - 190} ${by}H${bx + 190}M${bx} ${by - 190}V${by + 190}`, "axis");
    o += P(`M${bx + 98} ${by - 98}L${bx + 150} ${by - 172}H${bx + 215}`, "thin") + T(bx + 152, by - 180, "⌀ 300 H7");
    o += T(bx, by + 222, "FIG. 2 — MAIN BEARING", "mid");

    // Fig. 3: truss section
    o += P("M90 1180H560V1204H90ZM90 1400H560V1424H90Z");
    for (let i = 0; i < 5; i++) { const x = 90 + i * 94; o += P(`M${x} 1204L${x + 47} 1400L${x + 94} 1204M${x + 5} 1204L${x + 52} 1400`, "thin") + C(x + 47, 1392, 6); }
    o += dim(90, 560, 1464, "4 700") + T(325, 1500, "FIG. 3 — DECK TRUSS, TYP.", "mid");

    // Up top, behind the title
    o += C(200, 210, 120, "axis") + C(200, 210, 96, "thin") + P("M40 210H380M200 60V370", "axis");
    o += T(60, 48, "ALL DIMENSIONS IN MM") + T(60, 68, "ONE ERROR AND THE WHOLE THING COMES DOWN");
    o += P("M700 60H1090V330H700ZM700 150H1090M830 60V330M830 240H1090", "thin") + dim(700, 1090, 360, "3 900");

    s.innerHTML = `<g>${o}</g>`;
    return s;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const box = document.createElement("div");
    box.id = "original";
    box.setAttribute("aria-hidden", "true");
    const stamp = document.createElement("div");
    stamp.className = "stamp";
    stamp.innerHTML = "<b>Original</b><span>Do not write on this</span>";
    const plate = document.createElement("div");
    plate.className = "plate";
    plate.innerHTML = "<span>Drawing no.</span><b>0001 / A</b><span>Sheet</span><b>1 of 1</b><span>Copies</span><b>None</b><span>Status</span><b>Approved, finally</b>";
    box.append(blueprint(), stamp, plate);
    document.getElementById("root").prepend(box);
  });
})();
