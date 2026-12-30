// Dosing and mixing station: same sequence of steps as the TIA Portal program.
// Waiting, ingredient 1, ingredient 2, water, mixing, draining, then back to waiting.
const racine = document.querySelector("[data-malaxeur]");
const q = s => racine.querySelector(s);
const DOSES = [40, 22, 50], DEBIT = 13, MALAXAGE = 6, VIDANGE = 26;
const NOMS = ["Waiting", "Dosing ingredient 1", "Dosing ingredient 2", "Dosing water", "Mixing", "Draining"];
const HAUT = 345, BAS = 556, MAX = 125;
const etat = { etape: 0, marche: false, alarme: false, siloVide: false, doses: [0, 0, 0], temps: 0, cycles: 0 };
const couches = [...racine.querySelectorAll("[data-couche]")];
const puces = [...racine.querySelectorAll("[data-pas]")];
let avant = 0, visible = false, annonce = "";

const total = () => etat.doses[0] + etat.doses[1] + etat.doses[2];
const y = litres => BAS - (litres / MAX) * (BAS - HAUT);

function dire(t) { if (t !== annonce) { annonce = t; q("[data-etat]").textContent = t; } }

function avancer(dt) {
  if (!etat.marche || etat.alarme) return;
  const e = etat.etape;
  if (e === 0) etat.etape = 1;
  else if (e <= 3) {
    // The fault stops the cycle and stays latched until it is acknowledged.
    if (e === 1 && etat.siloVide) { etat.alarme = true; etat.marche = false; return; }
    etat.doses[e - 1] = Math.min(DOSES[e - 1], etat.doses[e - 1] + DEBIT * dt);
    if (etat.doses[e - 1] >= DOSES[e - 1]) { etat.etape++; etat.temps = MALAXAGE; }
  } else if (e === 4) {
    etat.temps -= dt;
    if (etat.temps <= 0) etat.etape = 5;
  } else {
    const reste = Math.max(0, total() - VIDANGE * dt), k = total() ? reste / total() : 0;
    etat.doses = etat.doses.map(d => d * k);
    if (reste < 0.2) { etat.doses = [0, 0, 0]; etat.etape = 0; etat.cycles++; }
  }
}

function dessiner() {
  const e = etat.etape, actif = etat.marche && !etat.alarme;
  let bas = 0;
  couches.forEach((c, i) => {
    c.setAttribute("y", y(bas + etat.doses[i]));
    c.setAttribute("height", Math.max(0, y(bas) - y(bas + etat.doses[i])));
    bas += etat.doses[i];
  });
  const mel = q("[data-melange]");
  mel.setAttribute("y", y(bas));
  mel.setAttribute("height", BAS - y(bas));
  mel.setAttribute("opacity", e === 4 ? Math.min(1, (MALAXAGE - etat.temps) / 3) : e === 5 ? 1 : 0);
  for (let i = 1; i <= 3; i++) q(`[data-ligne="${i}"]`).classList.toggle("actif", actif && e === i);
  q("[data-ligne=\"5\"]").classList.toggle("actif", actif && e === 5);
  q("[data-helice]").classList.toggle("actif", actif && e === 4);
  q("[data-silo1]").setAttribute("opacity", etat.siloVide ? 0 : 1);
  puces.forEach((p, i) => {
    if (i === e) p.setAttribute("aria-current", "step"); else p.removeAttribute("aria-current");
  });
  racine.classList.toggle("alarme", etat.alarme);
  q("[data-niveau]").textContent = Math.round(total());
  q("[data-reste]").textContent = e === 4 ? Math.ceil(Math.max(0, etat.temps)) : 0;
  q("[data-cycles]").textContent = etat.cycles;
  dire(etat.alarme ? "Alarm: low level in silo 1. The cycle is stopped." : etat.marche ? NOMS[e] : e ? `Paused: ${NOMS[e].toLowerCase()}` : "Waiting");
}

function boucle(t) {
  const dt = Math.min(0.1, (t - avant) / 1000);
  avant = t;
  avancer(dt);
  dessiner();
  if (visible) requestAnimationFrame(boucle);
}

const clic = (nom, f) => q(`[data-action="${nom}"]`).addEventListener("click", () => { f(); dessiner(); });
clic("marche", () => { if (!etat.alarme) etat.marche = true; });
clic("arret", () => { etat.marche = false; });
clic("vider", () => { etat.siloVide = true; if (etat.etape < 2) etat.marche = true; });
clic("acquitter", () => { etat.siloVide = false; if (etat.alarme) { etat.alarme = false; etat.marche = false; } });

new IntersectionObserver(e => {
  const v = e[0].isIntersecting;
  if (v && !visible) { visible = true; avant = performance.now(); requestAnimationFrame(boucle); }
  visible = v;
}, { threshold: 0.1 }).observe(racine);
dessiner();
