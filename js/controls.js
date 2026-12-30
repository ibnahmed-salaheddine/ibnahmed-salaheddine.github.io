// Connects the control panel (HTML buttons) to the 3D motor. The home page has no panel: the motor turns slowly.
// The speeds 100, 300 and 600 come from the Unity script of the digital twin.
const scene = document.querySelector("[data-moteur]");
const toile = scene.querySelector("canvas");
const pupitre = document.querySelector("[data-pupitre]");
const p = s => pupitre ? pupitre.querySelector(s) : null;
const boutons = pupitre ? [...pupitre.querySelectorAll("[data-vitesse]")] : [];
const urgence = p("[data-urgence]"), mesure = p("[data-mesure]"), message = p("[data-message]");
const recit = document.querySelector("[data-recit]");
const ouverture = document.querySelector("[data-ouverture]");
let moteur = null, bloque = false, consigne = 0;

function appliquer(v, texte) {
  consigne = v;
  boutons.forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.vitesse) === v)));
  if (moteur) moteur.regler(v);
  if (texte) message.textContent = texte;
  document.dispatchEvent(new CustomEvent("consigne", { detail: v }));
}

boutons.forEach(b => b.addEventListener("click", () => {
  if (bloque) { message.textContent = "Emergency stop is active. Reset it first."; return; }
  const v = Number(b.dataset.vitesse);
  appliquer(v, v ? `Speed ${v} sent.` : "Motor stopped.");
}));
if (urgence) urgence.addEventListener("click", () => {
  bloque = !bloque;
  urgence.setAttribute("aria-pressed", String(bloque));
  urgence.querySelector("span").textContent = bloque ? "Reset" : "Emergency stop";
  if (bloque) {
    appliquer(0);
    if (moteur) moteur.urgence();
    message.textContent = "Emergency stop. The motor stays locked until you reset it.";
  } else message.textContent = "Reset done. Choose a speed.";
});

// Scroll position, counted in steps of one screen.
function etape() {
  const r = recit.getBoundingClientRect(), blocs = recit.querySelectorAll("[data-etape]").length;
  return (-r.top / (r.height - innerHeight)) * (blocs - 1);
}

// Free space under the buttons, in pixels from the top of the screen.
function bande() {
  const haut = recit.getBoundingClientRect().top;
  return [recit.querySelector(".boutons").getBoundingClientRect().bottom - haut, innerHeight - 16];
}

async function demarrer() {
  try {
    const { monterMoteur } = await import("./motor.js");
    let dernier = -1;
    moteur = monterMoteur(toile, {
      etape: recit ? etape : null,
      bande: recit ? bande : null,
      mesure: v => { if (mesure && v !== dernier) { dernier = v; mesure.textContent = v; } }
    });
    scene.classList.add("pret");
    if (ouverture) {
      const maj = () => moteur.ouvrir(ouverture.value / 100);
      ouverture.addEventListener("input", maj);
      maj();
    }
    if (bloque) return;
    appliquer(consigne || (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 100));
  } catch (e) {
    // Without WebGL, the still image and all the text stay available.
    scene.classList.add("sans-3d");
    if (message) message.textContent = "3D is not available on this device.";
  }
}
// The page shows first, the 3D comes after.
if ("requestIdleCallback" in window) requestIdleCallback(demarrer, { timeout: 800 });
else setTimeout(demarrer, 200);
