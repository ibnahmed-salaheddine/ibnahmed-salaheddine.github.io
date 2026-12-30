// Values from the project: FB_Surveillance (SCL) and verification tests.
const etats = {
  normal: {
    diag: "No fault",
    texte: "All three zones are powered and the frequency is 50 Hz.",
    valeurs: [["Frequency", "50 Hz"], ["Allowed voltage", "90 to 110%"], ["Critical unbalance", "3%"]],
    zones: ["Normal", "Normal", "Normal"]
  },
  phase: {
    diag: "Phase loss, zone 1",
    texte: "One of the three wires is cut. The unbalance is far above the critical threshold of 3%.",
    valeurs: [["Measured unbalance", "49.6%"], ["Customers cut off in the zone", "33%"], ["Repair", "3 hours"], ["Estimated cost", "483,368 MAD"]],
    zones: ["Critical", "Normal", "Normal"], classes: ["defaut", "", ""], depart: ["d1", "phase"]
  },
  poste: {
    diag: "Substation loss, zone 2",
    texte: "Zone 2 has no voltage. Zones 1 and 3 stay powered.",
    valeurs: [["Voltage in zone 2", "0%"], ["Customers cut off in the zone", "100%"], ["Repair", "2 weeks"], ["Estimated cost", "19,817,864 MAD"]],
    zones: ["Normal", "Cut off", "Normal"], classes: ["", "defaut", ""], depart: ["d2", "coupe-total"]
  },
  frequence: {
    diag: "Frequency deviation, whole grid",
    texte: "25% of the generation is lost. Below 49 Hz, the PLC sheds 5% of the load to save the rest of the grid.",
    valeurs: [["Minimum without shedding", "48.71 Hz"], ["Recovery with shedding", "49.52 Hz"], ["Estimated cost", "84,254 MAD"]],
    zones: ["Shed", "Shed", "Shed"], classes: ["alerte", "alerte", "alerte"], generale: true
  }
};
const $ = id => document.getElementById(id);
const boutons = document.querySelectorAll(".commandes button");

function afficher(nom) {
  const e = etats[nom];
  boutons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.etat === nom)));
  $("diag").textContent = e.diag;
  $("explication").textContent = e.texte;
  $("lecture").classList.toggle("defaut", nom !== "normal");
  $("valeurs").replaceChildren(...e.valeurs.map(([t, v]) => {
    const ligne = document.createElement("div");
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = t; dd.textContent = v;
    ligne.append(dt, dd);
    return ligne;
  }));
  ["z1", "z2", "z3"].forEach((id, i) => {
    $(id).className = e.classes ? e.classes[i] : "";
    $(id).querySelector("span").textContent = e.zones[i];
  });
  ["d1", "d2", "d3"].forEach(id => $(id).setAttribute("class", "depart"));
  if (e.depart) $(e.depart[0]).classList.add(e.depart[1]);
  $("generale").setAttribute("class", e.generale ? "generale" : "");
}
boutons.forEach(b => b.addEventListener("click", () => afficher(b.dataset.etat)));
