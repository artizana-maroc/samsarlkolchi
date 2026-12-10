/* ============================================================
   Samsar Lekolchi — admin.js
   Panneau d'administration : ajouter / modifier / supprimer
   les annonces de listings.json via l'API GitHub (Contents API).

   SÉCURITÉ : le jeton GitHub saisi ici est conservé UNIQUEMENT
   dans le localStorage du navigateur de cet appareil. Il n'est
   présent dans AUCUN fichier du site et n'est envoyé qu'à
   api.github.com. Utiliser un jeton fine-grained limité au seul
   dépôt samsarlkolchi, permission Contents : Read and write.
   ============================================================ */
"use strict";

const LS_KEYS = {
  owner: "samsar_gh_owner",
  repo: "samsar_gh_repo",
  branch: "samsar_gh_branch",
  token: "samsar_gh_token"
};
const LISTINGS_PATH = "listings.json";

let cfg = { owner: "", repo: "", branch: "main", token: "" };
let listings = [];
let listingsSha = null;   // sha actuel de listings.json sur GitHub
let editingIndex = -1;    // -1 = ajout, sinon index en cours d'édition
let connected = false;

/* ---------- petits utilitaires ---------- */
const $ = id => document.getElementById(id);

function setStatus(id, msg, kind) {
  const el = $(id);
  el.textContent = msg || "";
  el.className = "status" + (kind ? " " + kind : "");
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Encodage base64 sûr pour l'UTF-8 (titres/description en arabe, accents…) */
function utf8ToB64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
}
function b64ToUtf8(b64) {
  const bin = atob(String(b64).replace(/\s/g, ""));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function sanitizeFileName(name) {
  return String(name || "photo")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "photo";
}

/* ---------- API GitHub ---------- */
function apiUrl(path) {
  return "https://api.github.com/repos/" +
    encodeURIComponent(cfg.owner) + "/" + encodeURIComponent(cfg.repo) +
    "/contents/" + path.split("/").map(encodeURIComponent).join("/");
}

async function ghRequest(path, options) {
  const opts = options || {};
  const res = await fetch(apiUrl(path) + (opts.query || ""), {
    method: opts.method || "GET",
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + cfg.token,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json"
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* réponse vide */ }
  return { res, data };
}

function describeError(res, data) {
  const msg = (data && data.message) ? data.message : "";
  if (res.status === 401) return "Jeton refusé (401). Vérifie que le jeton est correct et n'a pas expiré.";
  if (res.status === 403) return "Accès refusé (403). Le jeton doit avoir la permission Contents : Read and write sur ce dépôt. " + msg;
  if (res.status === 404) return "Introuvable (404). Vérifie le propriétaire, le nom du dépôt et la branche. " + msg;
  return "Erreur GitHub (" + res.status + "). " + msg;
}

/* ---------- connexion / chargement ---------- */
function saveSettings() {
  localStorage.setItem(LS_KEYS.owner, cfg.owner);
  localStorage.setItem(LS_KEYS.repo, cfg.repo);
  localStorage.setItem(LS_KEYS.branch, cfg.branch);
  localStorage.setItem(LS_KEYS.token, cfg.token); // uniquement sur cet appareil
}

function loadSettingsIntoForm() {
  $("ghOwner").value = localStorage.getItem(LS_KEYS.owner) || "artizana-maroc";
  $("ghRepo").value = localStorage.getItem(LS_KEYS.repo) || "samsarlkolchi";
  $("ghBranch").value = localStorage.getItem(LS_KEYS.branch) || "main";
  const savedToken = localStorage.getItem(LS_KEYS.token);
  if (savedToken) $("ghToken").value = savedToken;
}

async function loadListingsFromGitHub() {
  const { res, data } = await ghRequest(LISTINGS_PATH, { query: "?ref=" + encodeURIComponent(cfg.branch) });
  if (res.status === 404) {
    // Le fichier n'existe pas encore : on part d'une liste vide,
    // le premier enregistrement le créera.
    listings = [];
    listingsSha = null;
    return "nouveau";
  }
  if (!res.ok) throw new Error(describeError(res, data));
  listingsSha = data.sha;
  try {
    const parsed = JSON.parse(b64ToUtf8(data.content || ""));
    listings = Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    listings = [];
    throw new Error("Le fichier listings.json existe mais son contenu n'est pas lisible (JSON invalide). Corrige-le dans GitHub, puis recharge.");
  }
  return "ok";
}

async function connect() {
  cfg = {
    owner: $("ghOwner").value.trim(),
    repo: $("ghRepo").value.trim(),
    branch: $("ghBranch").value.trim() || "main",
    token: $("ghToken").value.trim()
  };
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    setStatus("loginStatus", "Remplis le propriétaire, le dépôt et le jeton, puis clique sur « Se connecter ».", "err");
    return;
  }
  setStatus("loginStatus", "Connexion à GitHub…", "info");
  try {
    const how = await loadListingsFromGitHub();
    saveSettings();
    connected = true;
    $("crudCard").classList.remove("hidden");
    renderTable();
    resetForm();
    setStatus("loginStatus",
      how === "nouveau"
        ? "Connectée. Le fichier listings.json n'existe pas encore dans le dépôt : il sera créé au premier enregistrement."
        : "Connectée. " + listings.length + " annonce(s) chargée(s) depuis GitHub.",
      "ok");
    setStatus("saveStatus", "", "");
  } catch (e) {
    connected = false;
    setStatus("loginStatus", e.message, "err");
  }
}

/* ---------- tableau des annonces ---------- */
const CAT_FR = { immobilier: "Immobilier", voitures: "Voitures", services: "Services" };

function renderTable() {
  const body = $("listingsBody");
  body.innerHTML = listings.map((l, i) =>
    "<tr>" +
      "<td>" + esc(l.title) + "</td>" +
      "<td>" + esc(CAT_FR[l.category] || l.category) + "</td>" +
      "<td>" + esc(l.city) + "</td>" +
      "<td>" + esc(l.price) + "</td>" +
      '<td><button type="button" class="btn-small" data-edit="' + i + '">Modifier</button>' +
      '<button type="button" class="btn-small danger" data-del="' + i + '">Supprimer</button></td>' +
    "</tr>"
  ).join("");
  $("noListings").classList.toggle("hidden", listings.length > 0);
  body.querySelectorAll("[data-edit]").forEach(btn =>
    btn.addEventListener("click", () => startEdit(Number(btn.dataset.edit))));
  body.querySelectorAll("[data-del]").forEach(btn =>
    btn.addEventListener("click", () => deleteListing(Number(btn.dataset.del))));
}

/* ---------- formulaire ajout / édition ---------- */
function resetForm() {
  editingIndex = -1;
  $("listingForm").reset();
  $("formHeading").textContent = "Ajouter une annonce";
  $("addUpdateBtn").textContent = "Ajouter l'annonce à la liste";
  $("cancelEditBtn").classList.add("hidden");
}

function startEdit(i) {
  const l = listings[i];
  if (!l) return;
  editingIndex = i;
  $("lCategory").value = l.category || "immobilier";
  $("lCity").value = l.city || "Rissani";
  $("lTitle").value = l.title || "";
  $("lPrice").value = l.price || "";
  $("lWhatsapp").value = l.whatsapp || "";
  $("lDescription").value = l.description || "";
  $("lPhoto").value = l.photo || "";
  $("formHeading").textContent = "Modifier l'annonce : " + (l.title || "");
  $("addUpdateBtn").textContent = "Mettre à jour l'annonce";
  $("cancelEditBtn").classList.remove("hidden");
  setStatus("formStatus", "Édition en cours. Pense ensuite à cliquer sur « Enregistrer sur le site ».", "info");
  $("formHeading").scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteListing(i) {
  const l = listings[i];
  if (!l) return;
  if (!window.confirm("Supprimer l'annonce « " + (l.title || "") + " » ?\n\nLa suppression sera publiée quand tu cliqueras sur « Enregistrer sur le site ».")) return;
  listings.splice(i, 1);
  if (editingIndex === i) resetForm();
  renderTable();
  setStatus("formStatus", "Annonce supprimée de la liste. Clique sur « Enregistrer sur le site » pour publier la suppression.", "info");
}

function onListingFormSubmit(e) {
  e.preventDefault();
  const title = $("lTitle").value.trim();
  const whatsapp = $("lWhatsapp").value.replace(/\D/g, "");
  if (!title) { setStatus("formStatus", "Le titre est obligatoire.", "err"); return; }
  if (!whatsapp) { setStatus("formStatus", "Le numéro WhatsApp du vendeur est obligatoire (format international, ex. 2126…).", "err"); return; }
  const item = {
    category: $("lCategory").value,
    title: title,
    city: $("lCity").value,
    price: $("lPrice").value.trim(),
    description: $("lDescription").value.trim(),
    whatsapp: whatsapp,
    photo: $("lPhoto").value.trim()
  };
  if (editingIndex >= 0) {
    listings[editingIndex] = item;
    setStatus("formStatus", "Annonce mise à jour dans la liste. Clique sur « Enregistrer sur le site » pour la publier.", "ok");
  } else {
    listings.push(item);
    setStatus("formStatus", "Annonce ajoutée à la liste. Clique sur « Enregistrer sur le site » pour la publier.", "ok");
  }
  resetForm();
  renderTable();
}

/* ---------- envoi d'une photo ---------- */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error("Impossible de lire ce fichier."));
    reader.readAsDataURL(file);
  });
}

async function uploadPhoto() {
  if (!connected) { setStatus("formStatus", "Connecte-toi d'abord à GitHub (étape 1).", "err"); return; }
  const input = $("lPhotoFile");
  const file = input.files && input.files[0];
  if (!file) { setStatus("formStatus", "Choisis d'abord une photo sur ton appareil.", "err"); return; }
  if (file.size > 5 * 1024 * 1024) { setStatus("formStatus", "Photo trop lourde (plus de 5 Mo). Choisis une photo plus légère.", "err"); return; }
  const path = "images/" + Date.now() + "-" + sanitizeFileName(file.name);
  setStatus("formStatus", "Envoi de la photo vers GitHub…", "info");
  try {
    const content = await fileToBase64(file);
    const { res, data } = await ghRequest(path, {
      method: "PUT",
      body: { message: "Ajout d'une photo via l'administration Samsar Lekolchi", content: content, branch: cfg.branch }
    });
    if (!res.ok) throw new Error(describeError(res, data));
    $("lPhoto").value = path; // chemin relatif : servi par GitHub Pages avec le site
    setStatus("formStatus", "Photo envoyée (" + path + "). Elle apparaîtra sur le site après l'enregistrement des annonces.", "ok");
  } catch (e) {
    setStatus("formStatus", e.message, "err");
  }
}

/* ---------- publication (commit listings.json) ---------- */
async function saveToSite() {
  if (!connected) { setStatus("saveStatus", "Connecte-toi d'abord à GitHub (étape 1).", "err"); return; }
  setStatus("saveStatus", "Enregistrement sur GitHub…", "info");
  const body = {
    message: "Mise à jour des annonces via l'administration (" + listings.length + " annonce(s))",
    content: utf8ToB64(JSON.stringify(listings, null, 2) + "\n"),
    branch: cfg.branch
  };
  if (listingsSha) body.sha = listingsSha;
  const { res, data } = await ghRequest(LISTINGS_PATH, { method: "PUT", body: body });
  if (res.status === 409 || res.status === 422) {
    setStatus("saveStatus",
      "Conflit de version : les données ont changé sur GitHub depuis ton chargement. Clique sur « Recharger les données », refais ta modification si besoin, puis enregistre à nouveau. Rien n'a été écrasé.",
      "err");
    return;
  }
  if (!res.ok) { setStatus("saveStatus", describeError(res, data), "err"); return; }
  if (data && data.content && data.content.sha) listingsSha = data.content.sha;
  setStatus("saveStatus", "Enregistré sur GitHub. Le site se met à jour dans 1 à 2 minutes (GitHub Pages).", "ok");
}

async function reloadData() {
  if (!connected) { setStatus("saveStatus", "Connecte-toi d'abord à GitHub (étape 1).", "err"); return; }
  setStatus("saveStatus", "Rechargement…", "info");
  try {
    await loadListingsFromGitHub();
    resetForm();
    renderTable();
    setStatus("saveStatus", "Données rechargées depuis GitHub (" + listings.length + " annonce(s)).", "ok");
  } catch (e) {
    setStatus("saveStatus", e.message, "err");
  }
}

/* ---------- branchements ---------- */
$("loginForm").addEventListener("submit", e => { e.preventDefault(); connect(); });
$("listingForm").addEventListener("submit", onListingFormSubmit);
$("cancelEditBtn").addEventListener("click", () => { resetForm(); setStatus("formStatus", "", ""); });
$("uploadPhotoBtn").addEventListener("click", uploadPhoto);
$("saveBtn").addEventListener("click", saveToSite);
$("reloadBtn").addEventListener("click", reloadData);
$("forgetTokenBtn").addEventListener("click", () => {
  localStorage.removeItem(LS_KEYS.token);
  $("ghToken").value = "";
  setStatus("loginStatus", "Jeton effacé de cet appareil. Il faudra le ressaisir à la prochaine connexion.", "info");
});

loadSettingsIntoForm();
if (localStorage.getItem(LS_KEYS.token)) {
  setStatus("loginStatus", "Un jeton est déjà enregistré sur cet appareil : clique sur « Se connecter ».", "info");
}
