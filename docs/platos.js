// Dibuja un plato ilustrado a partir del nombre y los ingredientes, para las recetas sin foto.
const quita = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const CAMPO = { legumbre: "#f5b63a", pasta: "#ee7b3c", arroz: "#8fc1b5", carne: "#c9563c", pescado: "#4f94c4", verdura: "#7fa650", sopa: "#e39a4c", huevos: "#f7cf57", otro: "#d98c7a" };
const plato = (() => {
  const c = (r, f, x = 0, y = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const e = (a, b, f, x = 0, y = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
  const q = (s, f) => `<rect x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="2.5" fill="${f}"/>`;
  const cubo = (s, a, b) => q(s, b) + `<rect x="${-s}" y="${-s}" width="${1.65 * s}" height="${1.65 * s}" rx="2" fill="${a}"/>`;
  // [palabras, piezas, tamaño de sombra, dibujo]
  const P = [
    ["berenjena", 3, 0, e(30, 15, "#4b2350") + e(26, 11.5, "#f0dcae") + e(20, 8, "#b5573a") + c(3, "#f7e3a0", -9, -2) + c(3.5, "#f7e3a0", 5, 2) + c(2.5, "#5f8f3a", 12, -2)],
    ["huevo", 3, 15, `<path d="M-15-4c2-13 19-14 24-6 6 2 9 9 5 15-3 9-15 12-22 7-8 0-9-9-7-16z" fill="#fffdf6"/>` + c(7, "#f7a81f") + c(2, "#ffe08a", -2.5, -2.5)],
    ["boniato", 6, 9, cubo(8.5, "#f08a35", "#c9601c")],
    ["calabaza", 7, 8, cubo(7.5, "#f59a2e", "#cf6d17")],
    ["albondiga", 7, 13, c(12.5, "#7c3d22") + c(10.5, "#a2583150", -2, -2) + c(8, "#b2683b", -3, -3) + c(1.5, "#5e2b15", 4, 4) + c(1.5, "#5e2b15", -5, 3)],
    ["calamar", 7, 0, `<circle r="9.5" fill="none" stroke="#e9cdb8" stroke-width="7"/><circle cx="-.6" cy="-.6" r="9.5" fill="none" stroke="#fff5ea" stroke-width="4.5"/>`],
    ["langostino|gamba", 6, 0, `<path d="M-9 7A11 11 0 1 1 8 9" fill="none" stroke="#e0673f" stroke-width="8.5" stroke-linecap="round"/><path d="M-8 5A10 10 0 1 1 8 7" fill="none" stroke="#ffb091" stroke-width="4" stroke-dasharray="5 2.5"/><path d="M8 9l8 0-5 7z" fill="#c94a28"/>`],
    ["salmon", 6, 9, cubo(9, "#fb8a62", "#d9603a") + `<path d="M-8-3l10-5M-8 3l14-8M-4 6l10-6" stroke="#ffd0bb" stroke-width="1.6"/>`],
    ["atun", 6, 9, `<path d="M-10-3l7-7 12 3 2 9-8 7-11-2z" fill="#a8624f"/><path d="M-9-3l7-6 10 3 0 6-8 4-8-1z" fill="#cf8d78"/>`],
    ["chorizo", 7, 8, c(8.5, "#8f2214") + c(7, "#c43a22") + c(1.4, "#ffc2a3", -3, -2) + c(1.2, "#ffc2a3", 2, -3) + c(1.5, "#ffc2a3", 1, 3)],
    ["jamon", 6, 0, `<path d="M-13 3c4-9 8 3 13-4s9 0 12-3c2 7-5 10-10 9s-12 7-15-2z" fill="#a62f36"/><path d="M-11 4c5-5 7 3 12-2s7 0 10-2" stroke="#f3b3a5" stroke-width="2.2" fill="none"/>`],
    ["ternera|carne picada|carne", 7, 9, `<path d="M-10-3l6-8 11 2 4 8-6 9-12-1z" fill="#5b2c1a"/><path d="M-9-3l6-6 9 2 2 6-6 5-9-1z" fill="#8a4a2c"/>`],
    ["pollo|pavo|conejo", 6, 9, `<path d="M-10-2l6-8 10 1 5 9-7 7-12-2z" fill="#c98d4e"/><path d="M-9-2l6-6 8 1 3 6-6 4-10-1z" fill="#eec48a"/>`],
    ["brocoli", 6, 9, `<path d="M-3 2h6l2 11h-9z" fill="#a9c774"/>` + c(7, "#3f7a2c", -6, 0) + c(7, "#3f7a2c", 6, 0) + c(8, "#579a3c", 0, -5) + c(3, "#79b955", -3, -8)],
    ["calabacin", 6, 9, c(10, "#48792f") + c(8.4, "#e6edb4") + c(4.5, "#d3df93") + c(1, "#f8f7d8", -2, 0) + c(1, "#f8f7d8", 2, 1) + c(1, "#f8f7d8", 0, -2)],
    ["noqui", 12, 7, e(9, 6.5, "#d9b265") + e(8, 5.2, "#f6dfa3", -.7, -.8) + `<path d="M-4-4l1 7M0-5l0 8M4-4l-1 7" stroke="#d9b265" stroke-width="1.2"/>`],
    ["garbanzo", 17, 5.5, c(6, "#c99442") + c(5, "#eabf6e", -.7, -.8) + c(1.3, "#b27d31", 2, 1)],
    ["lenteja", 34, 0, e(4.6, 3.4, "#5d3517") + e(3.4, 2.2, "#99632f", -.6, -.6)],
    ["cherry|tomat", 6, 7, c(7.2, "#b8230f") + c(6, "#e8412a", -.7, -.7) + e(2, 1.2, "#ffb7a3", -2.5, -3)],
    ["feta|queso", 7, 6, cubo(5.8, "#fffdf5", "#e3d5bd")],
    ["guisante", 14, 3.5, c(4.2, "#4f8a2c") + c(3, "#86bd4c", -.7, -.7)],
    ["haba|habita", 14, 0, e(7, 4.4, "#5f9434") + e(5.4, 3, "#a4cc6a", -.5, -.7)],
    ["espinaca|pak choi|pack choi", 6, 0, `<path d="M-13 6C-10-9 3-12 13-7 10 6-1 12-13 6z" fill="#3b7430"/><path d="M-11 5L10-6M-3 1l-1-6M2-2l5 4" stroke="#8fbf67" stroke-width="1.5" fill="none"/>`],
    ["aguacate", 4, 0, `<path d="M-13 4C-10-10 6-12 13-6 6-4-6 0-9 10z" fill="#5d8a35"/><path d="M-11 4C-8-7 4-9 10-6 4-4-6-1-8 7z" fill="#dbe58c"/>`],
    ["maiz", 12, 0, e(3.6, 3, "#e3a21c") + e(2.6, 2, "#ffd65a", -.4, -.5)],
    ["patata", 6, 8, cubo(7.5, "#f5d77e", "#d1a743")],
    ["pan|torta", 5, 9, q(9.5, "#a8642a") + q(7.4, "#eabd74")],
    ["ajo", 6, 0, `<path d="M-6 3C-6-4 1-7 6-5 6 2 1 6-6 3z" fill="#f7e8c4"/><path d="M-4 2C-3-2 1-4 4-4" stroke="#dcbf84" stroke-width="1.2" fill="none"/>`]
  ].map(p => [new RegExp("\\b(" + p[0] + ")"), p[1], p[2], p[3]]);
  const BASE = [["curry", "#dc6a2c"], ["sopa de ajo", "#c4632b"], ["mexican", "#c8492a"], ["lenteja", "#8d5526"], ["marmitako", "#d27a35"], ["guiso|gazpacho", "#9a5425"], ["albondiga|calamar", "#c24c28"], ["huevos al plato", "#cf4327"], ["evaporada|nata", "#f4e3c0"], ["garbanzo", "#dd9547"]];
  const memo = new Map();
  return r => {
    const nom = quita(r.nombre || ""), ing = quita((r.ingredientes || []).join(" ")).replace(/caldo de \w+|pan rallado|huevos?|tomate triturado|carne de pimiento/g, "").replace(/carne picada/g, m => /albondiga/.test(nom) ? "" : m), k = nom + "|" + ing;
    if (memo.has(k)) return memo.get(k);
    let h = 7; for (const ch of nom) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
    const base = (BASE.find(b => new RegExp(b[0]).test(nom)) || [0, "#f6ead8"])[1];
    const hits = [...P.filter(p => p[0].test(nom)), ...P.filter(p => !p[0].test(nom) && p[0].test(ing) && !/ajo/.test(p[0].source))].slice(0, 4);
    if (!hits.length) hits.push(P.find(p => p[0].test("tomate")), P.find(p => p[0].test("espinaca")), P.find(p => p[0].test("queso")));
    let s = `<circle cx="100" cy="100" r="98" fill="#e8d9c6"/><circle cx="99" cy="98" r="96" fill="#fffaf3"/><circle cx="100" cy="100" r="74" fill="#e6d5c0"/><circle cx="100.5" cy="101.5" r="72" fill="${base}"/>`;
    if (/arroz|rice|poke|coliflor/.test(nom)) for (let i = 0; i < 95; i++) { const a = i * 2.4, d = 68 * Math.sqrt(i / 95); s += `<ellipse cx="${(100 + d * Math.cos(a)).toFixed(1)}" cy="${(101 + d * Math.sin(a)).toFixed(1)}" rx="6" ry="2.7" fill="${i % 3 ? "#fffdf6" : "#e9dcbd"}" transform="rotate(${(rnd() * 180) | 0} ${(100 + d * Math.cos(a)).toFixed(1)} ${(101 + d * Math.sin(a)).toFixed(1)})"/>`; }
    if (/pasta|tallarin|noodle|espagueti|macarron|fideo/.test(nom)) for (let i = 0; i < 20; i++) { const R = 14 + rnd() * 34, a = rnd() * 6.28, d = rnd() * 22; s += `<circle cx="${(100 + d * Math.cos(a)).toFixed(1)}" cy="${(101 + d * Math.sin(a)).toFixed(1)}" r="${R.toFixed(1)}" fill="none" stroke="${i % 3 ? "#f6cf70" : "#d9a33f"}" stroke-width="4.2"/>`; }
    const bag = []; hits.forEach((p, i) => { const n = Math.max(2, Math.round(p[1] * (hits.length > 2 ? .8 : 1.25) * (i > 1 ? .7 : 1))); for (let j = 0; j < n; j++) bag.push([p, (j + rnd()) / n]); });
    bag.sort((a, b) => a[1] - b[1]);
    const N = bag.length, sc = N < 12 ? 1.25 : N < 22 ? 1.08 : .95;
    const pos = bag.map((_, i) => { const a = i * 2.39996 + h % 6, d = 57 * Math.sqrt((i + .4) / N); return [100 + d * Math.cos(a), 101 + d * Math.sin(a)]; });
    bag.map((b, i) => [b[0], pos[i]]).forEach(([p, [x, y]]) => { s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc})">${p[2] ? `<circle cx="2" cy="3" r="${p[2]}" fill="#3a140720"/>` : ""}<g transform="rotate(${((rnd() - .5) * (p[2] ? 50 : 300)) | 0})">${p[3]}</g></g>`; });
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * 60; s += `<path d="M0 0q3-5 6 0-3 4-6 0z" fill="#4f8a35" transform="translate(${(97 + d * Math.cos(a)).toFixed(1)} ${(100 + d * Math.sin(a)).toFixed(1)}) rotate(${(rnd() * 360) | 0})"/>`; }
    s = `<svg viewBox="0 0 200 200" aria-hidden="true">${s}</svg>`;
    memo.set(k, s); return s;
  };
})();
