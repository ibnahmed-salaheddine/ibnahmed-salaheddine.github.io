// Lights up the steps a command goes through, one after the other.
const etapes = [...document.querySelectorAll("[data-circuit] li")];
let minuteries = [];
document.addEventListener("consigne", () => {
  minuteries.forEach(clearTimeout);
  etapes.forEach(e => e.classList.remove("passe"));
  minuteries = etapes.flatMap((e, i) => [
    setTimeout(() => e.classList.add("passe"), i * 260),
    setTimeout(() => e.classList.remove("passe"), i * 260 + 900)
  ]);
});
