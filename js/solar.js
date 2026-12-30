// House in Azilal in 3D, as an architect's model: only the panels are dark. Same dimensions as the SketchUp model, real sun position on 21 December.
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
  renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 1, 200);
  const mat = (c, r = 0.85, met = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: met });
  const m = { mur: mat(0xfafaf8), toit: mat(0xeceeee), sol: mat(0xe2e5e6), bleu: mat(0x10283c, 0.22, 0.45), cadre: mat(0xb9c0c4, 0.35, 0.7), eau: mat(0x9aa3a8), bois: mat(0xb7bcbd), feuille: mat(0xd3dad5), vitre: mat(0x4c5b64, 0.15, 0.2), porte: mat(0x8d979c) };
  const ajoute = (geo, mt, x, y, z, parent = scene) => {
    const o = new T.Mesh(geo, mt);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const boite = (l, h, p) => new T.BoxGeometry(l, h, p);

  ajoute(new T.CylinderGeometry(13, 13, 0.4, 128), m.sol, 0, -0.2, 0).castShadow = false;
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
    ajoute(new T.CylinderGeometry(0.07, 0.09, 1.6, 12), m.bois, x, 0.8, z);
    ajoute(new T.SphereGeometry(1.2, 48, 32), m.feuille, x, 2.6, z);
  }

  scene.add(new T.HemisphereLight(0xf3f7fa, 0xaab0b3, 1.5));
  const jour = new T.DirectionalLight(0xffffff, 2.9);
  jour.castShadow = true;
  jour.shadow.mapSize.set(2048, 2048);
  Object.assign(jour.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 });
  jour.shadow.normalBias = 0.03;
  scene.add(jour);
  // North arrow on the ground.
  const fleche = new T.Shape([[0, 1.1], [0.55, -0.7], [0, -0.35], [-0.55, -0.7]].map(p => new T.Vector2(p[0], p[1])));
  const nord = ajoute(new T.ShapeGeometry(fleche), m.vitre, 8.6, 0.02, 6.4);
  nord.rotation.x = -Math.PI / 2;
  nord.castShadow = false;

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
    jour.color.setHSL(0.09, 0.7, 0.8 + 0.16 * (s.haut / 0.6));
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
