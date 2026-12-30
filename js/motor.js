// Asynchronous motor in 3D, built entirely in code (no downloaded model).
// Motor axis: local Y. Local +X points down once the motor lies on its side.
import * as T from "../vendor/three.module.js";

const TAU = Math.PI * 2;
const melange = (a, b, t) => a + (b - a) * t;
const doux = t => t * t * (3 - 2 * t);
const borne = (v, a, b) => Math.min(b, Math.max(a, v));

function materiaux() {
  return {
    peinture: new T.MeshPhysicalMaterial({ color: 0xff5c0f, roughness: 0.42, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.35, side: T.DoubleSide }),
    acier: new T.MeshStandardMaterial({ color: 0xd3dbe8, roughness: 0.28, metalness: 0.95 }),
    toles: new T.MeshStandardMaterial({ color: 0x8794ad, roughness: 0.46, metalness: 0.85 }),
    alu: new T.MeshStandardMaterial({ color: 0xf0f4fa, roughness: 0.38, metalness: 0.75 }),
    cuivre: new T.MeshStandardMaterial({ color: 0xe07a3c, roughness: 0.3, metalness: 1 }),
    plastique: new T.MeshStandardMaterial({ color: 0xdfe8f8, roughness: 0.6, metalness: 0, side: T.DoubleSide }),
    sombre: new T.MeshStandardMaterial({ color: 0x1b2444, roughness: 0.6, metalness: 0.2 })
  };
}

function extruder(forme, longueur) {
  const g = new T.ExtrudeGeometry(forme, { depth: longueur, bevelEnabled: false, curveSegments: 48 });
  g.translate(0, 0, -longueur / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}
const revolution = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 72);
const cylindre = (r, h, seg = 48) => new T.CylinderGeometry(r, r, h, seg);
function maille(geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}
// Repeats a part around the axis with a single draw call.
function couronne(geo, mat, n, rayon, y = 0, incline = 0) {
  const inst = new T.InstancedMesh(geo, mat, n);
  const o = new T.Object3D();
  o.rotation.order = "YXZ";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    o.position.set(Math.cos(a) * rayon, y, -Math.sin(a) * rayon);
    o.rotation.set(incline, a, 0);
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
  }
  return inst;
}

function creerCarcasse(m) {
  const g = new T.Group();
  const forme = new T.Shape();
  const n = 60;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, pas = TAU / n;
    const bas = Math.min(a, TAU - a) < 0.58, haut = Math.abs(a - Math.PI) < 0.4;
    const pts = bas || haut ? [[1.27, 0], [1.27, 0.5]] : [[1.2, 0], [1.2, 0.5], [1.42, 0.6], [1.42, 0.86]];
    pts.forEach(([r, f], k) => {
      const x = r * Math.cos(a + f * pas), y = r * Math.sin(a + f * pas);
      if (i === 0 && k === 0) forme.moveTo(x, y); else forme.lineTo(x, y);
    });
  }
  forme.closePath();
  const trou = new T.Path();
  trou.absarc(0, 0, 1.08, 0, TAU, true);
  forme.holes.push(trou);
  g.add(maille(extruder(forme, 2), m.peinture));
  const bride = revolution([[1.08, -0.05], [1.36, -0.05], [1.36, 0.05], [1.08, 0.05], [1.08, -0.05]]);
  g.add(maille(bride, m.peinture, 0, 1.02), maille(bride, m.peinture, 0, -1.02));
  for (const z of [-0.95, 0.95]) {
    g.add(maille(new T.BoxGeometry(0.14, 1.9, 0.62), m.peinture, 1.55, 0, z));
    const voile = maille(new T.BoxGeometry(0.6, 1.7, 0.12), m.peinture, 1.22, 0, z * 0.82);
    voile.rotation.y = z > 0 ? 0.35 : -0.35;
    g.add(voile);
    for (const y of [-0.7, 0.7]) g.add(orienter(maille(cylindre(0.09, 0.08, 6), m.acier, 1.46, y, z * 1.12)));
  }
  g.add(maille(new T.BoxGeometry(0.22, 0.9, 0.86), m.peinture, -1.34, 0.15, 0));
  g.add(maille(new T.BoxGeometry(0.4, 1.06, 1.02), m.peinture, -1.62, 0.15, 0));
  g.add(maille(new T.BoxGeometry(0.05, 0.98, 0.94), m.sombre, -1.835, 0.15, 0));
  const presse = maille(cylindre(0.13, 0.26, 6), m.acier, -1.62, 0.15, 0.62);
  presse.rotation.x = Math.PI / 2;
  g.add(presse);
  return g;
}
function orienter(mesh) { mesh.rotation.z = Math.PI / 2; return mesh; }

function creerFlasque(m, sens) {
  const g = new T.Group();
  const p = [[0.2, 0.34], [0.44, 0.34], [0.5, 0.2], [0.98, 0.1], [1.32, 0.07], [1.34, -0.05], [1.07, -0.05], [1.05, -0.12], [0.98, -0.02], [0.44, 0.04], [0.4, -0.06], [0.2, -0.06], [0.2, 0.34]];
  g.add(maille(revolution(p), m.peinture));
  g.add(couronne(new T.BoxGeometry(0.62, 0.12, 0.06), m.peinture, 8, 0.76, 0.16));
  g.add(couronne(cylindre(0.06, 0.1, 6), m.acier, 4, 1.2, 0.12));
  g.scale.y = sens;
  return g;
}

function creerStator(m) {
  const g = new T.Group();
  const forme = new T.Shape();
  forme.absarc(0, 0, 1.06, 0, TAU, false);
  const n = 36, dents = new T.Path(), pas = TAU / n;
  for (let i = n; i > 0; i--) {
    const a = i * pas;
    [[0.71, 0], [0.71, 0.45], [0.92, 0.47], [0.92, 0.98]].forEach(([r, f], k) => {
      const x = r * Math.cos(a - f * pas), y = r * Math.sin(a - f * pas);
      if (i === n && k === 0) dents.moveTo(x, y); else dents.lineTo(x, y);
    });
  }
  dents.closePath();
  forme.holes.push(dents);
  // The lamination stack: thin slices with a small gap between them.
  const tranche = extruder(forme, 0.112);
  const paquet = new T.InstancedMesh(tranche, m.toles, 12);
  const mat = new T.Matrix4();
  for (let i = 0; i < 12; i++) paquet.setMatrixAt(i, mat.makeTranslation(0, -0.6875 + i * 0.125, 0));
  g.add(paquet);
  g.add(maille(cylindre(1.03, 1.44, 48), new T.MeshStandardMaterial({ color: 0x4d5975, roughness: 0.7, metalness: 0.5, side: T.BackSide })));
  g.add(couronne(new T.BoxGeometry(0.16, 1.56, 0.055), m.cuivre, n, 0.82));
  for (const c of [1, -1]) {
    for (let i = 0; i < n; i++) {
      const a = i * pas, couche = i % 3, r = 0.8 + couche * 0.055, h = 0.24 + couche * 0.05, pts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6, b = a + t * pas * 5;
        pts.push(new T.Vector3(Math.cos(b) * r, c * (0.76 + Math.sin(t * Math.PI) * h), -Math.sin(b) * r));
      }
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.042, 6), m.cuivre));
    }
  }
  return g;
}

function creerRotor(m) {
  const g = new T.Group();
  g.add(maille(cylindre(0.65, 1.5, 64), m.toles));
  g.add(couronne(new T.BoxGeometry(0.05, 1.56, 0.045), m.alu, 28, 0.645, 0, 0.14));
  for (const c of [1, -1]) {
    g.add(maille(cylindre(0.63, 0.13), m.alu, 0, c * 0.8));
    g.add(couronne(new T.BoxGeometry(0.2, 0.16, 0.04), m.alu, 10, 0.5, c * 0.93));
    const bague = revolution([[0.17, -0.09], [0.24, -0.09], [0.24, 0.09], [0.17, 0.09]]);
    const bagueExt = revolution([[0.33, -0.09], [0.4, -0.09], [0.4, 0.09], [0.33, 0.09]]);
    const y = c * 1.22;
    g.add(maille(bague, m.acier, 0, y), maille(bagueExt, m.acier, 0, y));
    g.add(couronne(new T.SphereGeometry(0.062, 16, 12), m.acier, 9, 0.285, y));
  }
  g.add(maille(cylindre(0.2, 2.6), m.acier));
  g.add(maille(cylindre(0.165, 4.5), m.acier, 0, 0.2));
  g.add(maille(new T.BoxGeometry(0.1, 0.72, 0.09), m.sombre, 0.155, 2.0, 0));
  return g;
}

function creerVentilateur(m) {
  const g = new T.Group();
  g.add(maille(cylindre(0.3, 0.26), m.plastique));
  g.add(maille(cylindre(1.02, 0.04), m.plastique, 0, 0.13));
  g.add(couronne(new T.BoxGeometry(0.76, 0.32, 0.045), m.plastique, 9, 0.64, -0.04));
  return g;
}

function creerCapot(m) {
  const g = new T.Group();
  g.add(maille(revolution([[1.36, 0.42], [1.38, 0.42], [1.38, -0.3], [1.28, -0.42], [1.1, -0.44], [1.1, -0.42], [1.27, -0.4], [1.36, -0.29], [1.36, 0.42]]), m.peinture));
  for (let r = 0.2; r < 1.1; r += 0.15) {
    const t = maille(new T.TorusGeometry(r, 0.02, 6, 48), m.peinture, 0, -0.43);
    t.rotation.x = Math.PI / 2;
    g.add(t);
  }
  g.add(couronne(new T.BoxGeometry(1.1, 0.03, 0.05), m.peinture, 6, 0.56, -0.43));
  g.add(maille(cylindre(0.2, 0.04), m.peinture, 0, -0.43));
  return g;
}

function eclairage(renderer, scene) {
  // Light studio built in code, for the reflections.
  const studio = new T.Scene();
  studio.background = new T.Color(0x16309a);
  const panneau = (c, f, l, h, p) => {
    const q = maille(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f), side: T.DoubleSide }), ...p);
    q.lookAt(0, 0, 0);
    studio.add(q);
  };
  panneau(0xffffff, 9, 7, 3, [0, 7, 2]);
  panneau(0xffffff, 4, 2, 6, [-7, 1, 3]);
  panneau(0xbfd2ff, 3, 3, 6, [7, 0, -2]);
  panneau(0xffc9a0, 2, 6, 2, [0, -6, 3]);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio, 0.03).texture;
  pm.dispose();
  const cle = new T.DirectionalLight(0xffffff, 2.2);
  cle.position.set(-3, 6, 6);
  scene.add(cle);
}

// Position of each part on the axis: [assembled, open]
const PLACES = { capot: [-1.5, -5.5], ventilateur: [-1.5, -4.3], arriere: [-1.08, -3.3], carcasse: [0, -1.5], stator: [0, 1.15], rotor: [0, 3.65], avant: [1.08, 5.5] };

// Scroll steps. sortie = how far the parts already seen move away, to leave room for the text.
// centre = target point on the axis, large = visible width in units.
const ETAPES = [
  { ouvre: 0, centre: 0.3, large: 7, lacet: -0.62, tangage: 0.26, sortie: 0, haut: 0.07 },
  { ouvre: 1, centre: -4.1, large: 6.2, lacet: 0.72, tangage: 0.2, sortie: 0, haut: 0 },
  { ouvre: 1, centre: 1.45, large: 5, lacet: -0.72, tangage: 0.24, sortie: 17, haut: 0 },
  { ouvre: 1, centre: 3.15, large: 7, lacet: -0.35, tangage: 0.3, sortie: 17, haut: 0 }
];

export function monterMoteur(toile, options = {}) {
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 100);
  eclairage(renderer, scene);

  const m = materiaux();
  const pieces = {
    capot: creerCapot(m), ventilateur: creerVentilateur(m), arriere: creerFlasque(m, -1),
    carcasse: creerCarcasse(m), stator: creerStator(m), rotor: creerRotor(m), avant: creerFlasque(m, 1)
  };
  const axe = new T.Group();
  axe.rotation.z = -Math.PI / 2;
  axe.add(...Object.values(pieces));
  const pivot = new T.Group();
  pivot.add(axe);
  scene.add(pivot);

  const etat = { consigne: 0, vitesse: 0, urgence: false, visible: true, etape: 0, tire: 0, tirePitch: 0, ouvre: options.ouvre || 0 };
  let l = 1, h = 1, portrait = false, avant = 0, souris = 0, lisse = 0, bande = [0, 1];

  function dimensionner() {
    const r = toile.getBoundingClientRect();
    if (!r.width || !r.height) return;
    l = r.width; h = r.height;
    portrait = l / h < 0.9;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, portrait ? 1.75 : 2));
    renderer.setSize(l, h, false);
    camera.aspect = l / h;
    if (options.bande) bande = options.bande();
  }

  function cadrer() {
    const pos = options.etape ? borne(options.etape(), 0, ETAPES.length - 1) : 0;
    lisse = calme.matches ? pos : melange(lisse, pos, 0.14);
    const i = Math.min(Math.floor(lisse), ETAPES.length - 2), t = doux(borne(lisse - i, 0, 1));
    const a = ETAPES[i], b = ETAPES[i + 1], v = k => melange(a[k], b[k], t);
    if (options.etape) etat.ouvre = v("ouvre");
    const libre = !options.etape;
    const ouvre = etat.ouvre;
    for (const k in pieces) pieces[k].position.y = melange(PLACES[k][0], PLACES[k][1], ouvre) - (!libre && PLACES[k][1] < 0 ? v("sortie") : 0);

    pivot.rotation.set(v("tangage") + etat.tirePitch + souris * 0.02, v("lacet") + etat.tire + souris * 0.12, 0, "ZXY");
    if (portrait) pivot.rotation.z = -0.5 * ouvre;
    axe.position.x = -(libre ? melange(0.3, 0.1, ouvre) : v("centre"));

    const large = libre ? melange(6.4, 12.4, ouvre) : v("large");
    const part = libre ? 0.94 : portrait ? 1 : 0.62;
    const demi = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const dL = large / (part * camera.aspect * 2 * demi), dH = (libre ? 4.2 : portrait ? 7.2 : 5) / (2 * demi);
    let recul = Math.max(dL, dH), monte = v("haut");
    if (portrait && !libre) {
      // On a phone, the closed motor fits between the buttons and the panel.
      const k = borne(lisse, 0, 1), vide = Math.max(60, bande[1] - bande[0]);
      recul = melange(Math.max(dL, (4.1 * h) / vide / (2 * demi)), recul, k);
      monte = melange(0.5 - (bande[0] + bande[1]) / 2 / h, 0.17, k);
    }
    camera.position.set(0, 0, recul);
    const dx = libre || portrait ? 0 : -0.19 * l;
    const dy = libre ? 0 : monte * h;
    camera.setViewOffset(l, h, dx, dy, l, h);
    camera.updateProjectionMatrix();
  }

  function image(temps) {
    const dt = Math.min(0.05, (temps - avant) / 1000 || 0.016);
    avant = temps;
    // The emergency stop brakes much faster than a normal stop.
    etat.vitesse += (etat.consigne - etat.vitesse) * (1 - Math.exp(-dt * (etat.urgence ? 9 : 1.6)));
    if (Math.abs(etat.consigne - etat.vitesse) < 0.5) etat.vitesse = etat.consigne;
    const angle = (etat.vitesse / 600) * 11 * dt;
    pieces.rotor.rotation.y += angle;
    pieces.ventilateur.rotation.y += angle;
    cadrer();
    renderer.render(scene, camera);
    if (options.mesure) options.mesure(Math.round(etat.vitesse));
  }

  const actualiser = () => renderer.setAnimationLoop(etat.visible && !document.hidden ? image : null);
  new IntersectionObserver(e => { etat.visible = e[0].isIntersecting; actualiser(); }).observe(toile);
  document.addEventListener("visibilitychange", actualiser);
  new ResizeObserver(dimensionner).observe(toile);
  dimensionner();

  // Drag the motor to turn it.
  let prise = null;
  toile.addEventListener("pointerdown", e => { prise = [e.clientX, e.clientY]; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener("pointermove", e => {
    if (!prise) { if (e.pointerType === "mouse" && !calme.matches) souris = (e.clientX / innerWidth) * 2 - 1; return; }
    etat.tire += (e.clientX - prise[0]) * 0.008;
    if (e.pointerType === "mouse") etat.tirePitch = borne(etat.tirePitch + (e.clientY - prise[1]) * 0.005, -0.7, 0.7);
    prise = [e.clientX, e.clientY];
  });
  for (const f of ["pointerup", "pointercancel"]) toile.addEventListener(f, () => { prise = null; });

  return {
    regler(v) { etat.consigne = v; etat.urgence = false; },
    urgence() { etat.consigne = 0; etat.urgence = true; },
    ouvrir(t) { etat.ouvre = t; }
  };
}
