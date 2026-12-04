// ============ Espace administrateur (appelle php/admin.php) ============
let csrf = "";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const nf = (n) => Number(n).toLocaleString("fr-FR");
const STATUTS = ["en_attente", "en_preparation", "livree", "annulee"];

async function api(action, extra = {}) {
  const res = await fetch("php/admin.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, csrf, ...extra }),
  });
  return res.json();
}

async function initAdmin() {
  const s = await api("session");
  csrf = s.csrf || "";
  $("admin-login").classList.toggle("hidden", s.ok);
  $("admin-dashboard").classList.toggle("hidden", !s.ok);
  if (s.ok) charger();
}

// ---------- Connexion / déconnexion ----------
$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const r = await api("login", { user: f.get("user"), pass: f.get("pass") });
  if (r.ok) {
    csrf = r.csrf;
    e.target.reset();
    $("login-err").textContent = "";
    initAdmin();
  } else {
    $("login-err").textContent = r.message || "Erreur de connexion.";
  }
});

$("logout").addEventListener("click", async () => {
  await api("logout");
  initAdmin();
});

// ---------- Chargement et affichage ----------
async function charger() {
  const r = await api("liste");
  if (!r.ok) {
    initAdmin();
    return;
  }

  const actives = r.commandes.filter((c) => c.statut !== "annulee");
  $("stats").textContent =
    `${actives.length} commandes · ${nf(actives.reduce((s, c) => s + c.total, 0))} FCFA`;

  $("table-commandes").innerHTML = r.commandes.length
    ? r.commandes
        .map(
          (c) => `
    <tr>
      <td>#${c.id}</td>
      <td><small>${esc(c.date)}</small></td>
      <td>${esc(c.client)}<br><small>${esc(c.telephone)} · ${esc(c.adresse)}</small></td>
      <td>${c.articles.map((a) => esc(a.quantite + "× " + a.nom)).join("<br>")}</td>
      <td>${nf(c.total)}</td>
      <td><select data-statut="${c.id}">
        ${STATUTS.map((s) => `<option value="${s}" ${c.statut === s ? "selected" : ""}>${s.replace("_", " ")}</option>`).join("")}
      </select></td>
    </tr>`,
        )
        .join("")
    : '<tr><td colspan="6" class="empty">Aucune commande pour le moment.</td></tr>';

  $("table-plats").innerHTML = r.plats
    .map(
      (p) => `
    <tr>
      <td>${esc(p.nom)}</td><td>${esc(p.categorie)}</td><td>${nf(p.prix)}</td>
      <td><button type="button" class="add" data-toggle="${p.id}">${p.disponible ? "Oui" : "Non"}</button></td>
      <td><button type="button" class="add" data-suppr="${p.id}">Supprimer</button></td>
    </tr>`,
    )
    .join("");
}

$("table-commandes").addEventListener("change", async (e) => {
  const id = e.target.dataset.statut;
  if (id) {
    await api("statut", { id: +id, statut: e.target.value });
    charger();
  }
});

$("table-plats").addEventListener("click", async (e) => {
  const t = e.target.dataset;
  if (t.toggle) {
    await api("toggle", { id: +t.toggle });
    charger();
  }
  if (t.suppr && confirm("Supprimer ce plat ?")) {
    await api("supprimer", { id: +t.suppr });
    charger();
  }
});

$("plat-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const r = await api("ajout", {
    nom: f.nom,
    description: f.description,
    prix: +f.prix,
    categorie: f.categorie,
  });
  if (r.ok) {
    e.target.reset();
    charger();
  } else {
    alert(r.message || "Erreur.");
  }
});

initAdmin();
