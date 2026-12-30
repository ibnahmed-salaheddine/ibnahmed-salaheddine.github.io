// Swing equation of the grid, ported from the MATLAB script frequence_scenario.m.
const P = { f0: 50, H: 5, D: 1, R: 0.05, Tg: 2, panne: 2, seuil: 49 };
const L = 640, H = 340, MG = 52, MB = 34, FMIN = 47.5, FMAX = 50.2, DUREE = 30;

export function calculer(perte, delestage) {
  const dt = 0.005, n = DUREE / dt, pts = [];
  let df = 0, pm = 0, actif = false, min = P.f0;
  for (let i = 0; i <= n; i++) {
    const t = i * dt, f = P.f0 + P.f0 * df;
    if (f < min) min = f;
    if (delestage > 0 && !actif && f < P.seuil) actif = true;
    if (i % 20 === 0) pts.push([t, f]);
    const ddf = (pm - (t >= P.panne ? perte : 0) + (actif ? delestage : 0) - P.D * df) / (2 * P.H);
    const dpm = (-df / P.R - pm) / P.Tg;
    df += ddf * dt;
    pm += dpm * dt;
  }
  return { pts, min, fin: pts[pts.length - 1][1], actif };
}

const x = t => MG + (t / DUREE) * (L - MG - 8);
const y = f => 8 + ((FMAX - Math.max(FMIN, f)) / (FMAX - FMIN)) * (H - MB - 8);
const trace = pts => "M" + pts.map(p => `${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join("L");
const hz = v => v.toFixed(2) + "\u00a0Hz";

const racine = document.querySelector("[data-frequence]");
if (racine) {
  const q = s => racine.querySelector(s), perte = q("#perte"), del = q("#delestage");
  const maj = () => {
    const p = perte.value / 100, d = del.value / 100, sans = calculer(p, 0), avec = calculer(p, d);
    q("[data-sans]").setAttribute("d", trace(sans.pts));
    q("[data-avec]").setAttribute("d", trace(avec.pts));
    q("[data-perte]").textContent = perte.value + "%";
    q("[data-del]").textContent = del.value + "%";
    q("[data-min-sans]").textContent = hz(sans.min);
    q("[data-fin-sans]").textContent = hz(sans.fin);
    q("[data-min-avec]").textContent = hz(avec.min);
    q("[data-fin-avec]").textContent = hz(avec.fin);
    q("[data-verdict]").textContent = !avec.actif
      ? sans.min < P.seuil ? "No load shedding is set." : "The frequency stays above 49\u00a0Hz: no load shedding is needed."
      : avec.fin >= 49.5 ? "Load shedding brings the grid back above 49.5\u00a0Hz." : "This is not enough: more load must be shed.";
  };
  perte.addEventListener("input", maj);
  del.addEventListener("input", maj);
  maj();
}
