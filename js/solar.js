// House in Azilal in 3D: same dimensions as the SketchUp model, real sun position on 21 December.
// Axes: X to the east, Y up, Z to the south. Unit: metre.
import * as T from "../vendor/three.module.js";

const RAD = Math.PI / 180, LAT = 31.96 * RAD, DECL = -23.44 * RAD, MIDI = 12.4;

export function soleil(heure) {
  const H = (heure - MIDI) * 15 * RAD;
  const haut = Math.asin(Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(DECL) * Math.cos(LAT));
  return { haut, az, dir: new T.Vector3(-Math.sin(az) * Math.cos(haut), Math.sin(haut), Math.cos(az) * Math.cos(haut)) };
}

export function monterMaison(toile) {
  const renderer = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.3;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 1, 200);
  const mat = (c, r = 0.85, met = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: met });
  const m = { mur: mat(0xf6f1ea), toit: mat(0xe9e2d8), sol: mat(0xf2b27a), bleu: mat(0x173bc4, 0.25, 0.4), cadre: mat(0xffffff, 0.4, 0.3), eau: mat(0x2b3350), bois: mat(0x7a4a2a), feuille: mat(0x35b07f), vitre: mat(0x9cc3ff, 0.2), porte: mat(0xff5c0f) };
  const ajoute = (geo, mt, x, y, z, parent = scene) => {
    const o = new T.Mesh(geo, mt);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const boite = (l, h, p) => new T.BoxGeometry(l, h, p);

  ajoute(new T.CylinderGeometry(13, 13, 0.5, 96), m.sol, 0, -0.25, 0).castShadow = false;
  ajoute(boite(10, 3, 8), m.mur, 0, 1.5, 0);
  ajoute(boite(9.6, 0.02, 7.6), m.toit, 0, 3.01, 0);
  // Parapet: 0.5 m high, 0.2 m thick
  ajoute(boite(10, 0.5, 0.2), m.mur, 0, 3.25, 3.9);
  ajoute(boite(10, 0.5, 0.2), m.mur, 0, 3.25, -3.9);
  ajoute(boite(0.2, 0.5, 7.6), m.mur, 4.9, 3.25, 0);
  ajoute(boite(0.2, 0.5, 7.6), m.mur, -4.9, 3.25, 0);
  ajoute(boite(1, 2.1, 0.06), m.porte, 0, 1.05, 4.02);
  for (const x of [-3, 3]) ajoute(boite(1.4, 1, 0.06), m.vitre, x, 1.7, 4.02);
  // Three 1.638 x 0.982 m panels at 45°, lower edge 0.3 m above the roof and 1.5 m from the south parapet
  const champ = new T.Group();
  champ.position.set(0, 3.3, 2.3);
  champ.rotation.x = 45 * RAD;
  scene.add(champ);
  for (let i = -1; i <= 1; i++) {
    ajoute(boite(0.982, 0.04, 1.638), m.cadre, i * 1.002, 0, -0.819, champ);
    for (let a = 0; a < 6; a++) for (let b = 0; b < 10; b++)
      ajoute(boite(0.142, 0.02, 0.142), m.bleu, i * 1.002 - 0.3875 + a * 0.155, 0.025, -0.115 - b * 0.156, champ).castShadow = false;
  }
  for (const x of [-1.45, 1.45]) {
    ajoute(boite(0.06, 1.4, 0.06), m.cadre, x, 3.7, 1.2);
    ajoute(boite(0.06, 0.3, 0.06), m.cadre, x, 3.15, 2.25);
  }
  ajoute(new T.CylinderGeometry(0.5, 0.5, 1.2, 40), m.eau, -1.5, 3.62, -2.2);
  ajoute(boite(2, 2.5, 2), m.mur, 6, 1.25, 0);
  ajoute(boite(2.1, 0.12, 2.1), m.porte, 6, 2.56, 0);
  for (const [x, z] of [[-10, 1], [-9.5, -6], [-3, -10.8], [5, -10.5], [10.5, -5]]) {
    ajoute(new T.CylinderGeometry(0.16, 0.2, 1.6, 12), m.bois, x, 0.8, z);
    ajoute(new T.IcosahedronGeometry(1.25, 2), m.feuille, x, 2.6, z);
  }

  scene.add(new T.HemisphereLight(0xbcd0ff, 0xd08a5a, 1.15));
  const jour = new T.DirectionalLight(0xffffff, 3);
  jour.castShadow = true;
  jour.shadow.mapSize.set(2048, 2048);
  Object.assign(jour.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 });
  jour.shadow.normalBias = 0.03;
  scene.add(jour);
  const astre = new T.Mesh(new T.SphereGeometry(0.75, 32, 24), new T.MeshBasicMaterial({ color: 0xffc53d }));
  scene.add(astre);

  let angle = -0.55, demande = 0, prise = null;
  function rendre() {
    demande = 0;
    const r = toile.getBoundingClientRect();
    if (!r.width) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    const d = Math.max(48, 66 / camera.aspect);
    camera.position.set(Math.sin(angle) * d * 0.86, d * 0.46, Math.cos(angle) * d * 0.86);
    camera.lookAt(0, 2.2, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const demander = () => { if (!demande) demande = requestAnimationFrame(rendre); };
  new ResizeObserver(demander).observe(toile);
  toile.addEventListener("pointerdown", e => { prise = e.clientX; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener("pointermove", e => { if (prise !== null) { angle -= (e.clientX - prise) * 0.008; prise = e.clientX; demander(); } });
  for (const f of ["pointerup", "pointercancel"]) toile.addEventListener(f, () => { prise = null; });

  return heure => {
    const s = soleil(heure);
    jour.position.copy(s.dir).multiplyScalar(45);
    jour.color.setHSL(0.09, 0.9, 0.62 + 0.3 * (s.haut / 0.6));
    astre.position.copy(s.dir).multiplyScalar(14);
    demander();
    return s;
  };
}

const racine = document.querySelector("[data-solaire]");
if (racine) {
  const curseur = racine.querySelector("input"), q = s => racine.querySelector(s);
  try {
    const placer = monterMaison(q("canvas"));
    const maj = () => {
      const h = Number(curseur.value), s = placer(h), min = Math.round((h % 1) * 60);
      const texte = `${Math.floor(h)}:${String(min).padStart(2, "0")}`;
      q("[data-heure]").textContent = texte;
      q("[data-hauteur]").textContent = (s.haut / RAD).toFixed(1) + "°";
      curseur.setAttribute("aria-valuetext", texte);
    };
    curseur.addEventListener("input", maj);
    maj();
    q(".scene").classList.add("pret");
  } catch (e) { q(".scene").classList.add("sans-3d"); }
}
