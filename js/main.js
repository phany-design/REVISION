// ============ Site public : menu, panier, commande ============
const cart = {}; // { id: { nom, prix, quantite } }
const fmt = (n) => Number(n).toLocaleString("fr-FR");

const listEl = document.getElementById("cart-list");
const totalEl = document.getElementById("cart-total");
const countEl = document.getElementById("cart-count");
const msgEl = document.getElementById("msg");
const menuEl = document.getElementById("menu-container");

// ---------- Menu (chargé depuis php/menu.php) ----------
async function chargerMenu() {
  try {
    const res = await fetch("php/menu.php");
    const data = await res.json();
    menuEl.innerHTML = "";
    const categories = Object.keys(data.menu).sort();
    if (categories.length === 0) {
      menuEl.innerHTML =
        '<p class="empty">Aucun plat disponible pour le moment.</p>';
      return;
    }
    categories.forEach((cat) => {
      const h3 = document.createElement("h3");
      h3.textContent = cat;
      const grid = document.createElement("div");
      grid.className = "grid";

      data.menu[cat].forEach((p) => {
        const card = document.createElement("article");
        card.className = "card reveal";
        card.innerHTML =
          '<div><h4></h4><p></p></div><div class="card-foot"><strong></strong><button type="button" class="add">+ Ajouter</button></div>';
        card.querySelector("h4").textContent = p.nom;
        card.querySelector("p").textContent = p.description;
        card.querySelector("strong").textContent = fmt(p.prix) + " FCFA";
        card
          .querySelector(".add")
          .addEventListener("click", (e) => ajouterAuPanier(p, e.target));
        grid.appendChild(card);
        observer.observe(card);
      });
      menuEl.append(h3, grid);
    });
  } catch (err) {
    menuEl.innerHTML =
      '<p class="err">Impossible de charger le menu. Vérifiez que le site est lancé via WAMP (http://localhost/...).</p>';
  }
}

// ---------- Panier ----------
function ajouterAuPanier(p, btn) {
  if (cart[p.id]) cart[p.id].quantite++;
  else cart[p.id] = { nom: p.nom, prix: p.prix, quantite: 1 };
  renderCart();
  btn.textContent = "✓ Ajouté";
  setTimeout(() => (btn.textContent = "+ Ajouter"), 800);
}

function renderCart() {
  const ids = Object.keys(cart);
  listEl.innerHTML = "";
  let total = 0,
    count = 0;
  if (ids.length === 0)
    listEl.innerHTML = '<li class="empty">Votre panier est vide.</li>';

  ids.forEach((id) => {
    const it = cart[id];
    total += it.prix * it.quantite;
    count += it.quantite;
    const li = document.createElement("li");
    li.innerHTML = `<span class="nom"></span><span class="qty">
        <button type="button" data-act="minus" data-id="${id}" aria-label="Retirer">−</button>
        <b>${it.quantite}</b>
        <button type="button" data-act="plus" data-id="${id}" aria-label="Ajouter">+</button>
      </span><span>${fmt(it.prix * it.quantite)} FCFA</span>`;
    li.querySelector(".nom").textContent = it.nom;
    listEl.appendChild(li);
  });
  totalEl.textContent = fmt(total);
  countEl.textContent = count;
}

listEl.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const id = b.dataset.id;
  cart[id].quantite += b.dataset.act === "plus" ? 1 : -1;
  if (cart[id].quantite <= 0) delete cart[id];
  renderCart();
});

// ---------- Envoi de la commande (php/commander.php) ----------
document.getElementById("order-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  msgEl.className = "";
  const items = Object.keys(cart).map((id) => ({
    id: parseInt(id, 10),
    quantite: cart[id].quantite,
  }));
  if (items.length === 0) {
    msgEl.textContent = "Ajoutez au moins un plat au panier.";
    msgEl.className = "err";
    return;
  }
  const f = new FormData(e.target);
  try {
    const res = await fetch("php/commander.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client: f.get("client"),
        telephone: f.get("telephone"),
        adresse: f.get("adresse"),
        items,
      }),
    });
    const data = await res.json();
    msgEl.textContent = data.message;
    msgEl.className = data.ok ? "ok" : "err";
    if (data.ok) {
      Object.keys(cart).forEach((k) => delete cart[k]);
      renderCart();
      e.target.reset();
    }
  } catch (err) {
    msgEl.textContent = "Erreur réseau, réessayez.";
    msgEl.className = "err";
  }
});

// ---------- Animation d'apparition ----------
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("visible");
        observer.unobserve(en.target);
      }
    });
  },
  { threshold: 0.15 },
);

renderCart();
chargerMenu();
