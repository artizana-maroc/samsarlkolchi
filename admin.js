/* Samsar Lekolchi — admin.js (v3, Supabase)
   Connexion par lien magique (e-mail) pour Emma, file de validation
   des annonces déposées par les vendeurs (status "pending"),
   annonces publiées (status "approved"), ajout manuel direct.
   La sécurité vient des règles RLS Supabase : seule l'adresse
   administratrice authentifiée peut modifier les annonces.
   Aucun jeton GitHub n'est nécessaire dans cette version.
*/
const ADMIN_REDIRECT = "https://samsarlkolchi.com/admin.html";
const SESSION_KEY = "samsar_admin_session";
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const CAT_LABEL = {
  immobilier: "Immobilier",
  voitures: "Voitures",
  services: "Services",
  emploi: "Emploi",
  electronique: "Électronique & Téléphones",
  maison: "Meubles & Maison",
  mariage: "Mariage & Fêtes",
  animaux: "Animaux",
  agriculture: "Agriculture",
  mode: "Vêtements & Mode",
  autre: "Autre"
};

const SUPABASE_READY =
  typeof SUPABASE_URL === "string" &&
  SUPABASE_URL.indexOf("YOUR-PROJECT") === -1 &&
  typeof SUPABASE_ANON_KEY === "string" &&
  SUPABASE_ANON_KEY.indexOf("YOUR-ANON") === -1;

const $ = id => document.getElementById(id);

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function setStatus(id, msg, kind) {
  const el = $(id);
  el.textContent = msg || "";
  el.className = "status" + (kind ? " " + kind : "");
}

/* ---------- session ---------- */
function saveSession(s) { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch (e) { return null; }
}
function clearSession() { localStorage.removeItem(SESSION_KEY); }

/* Le lien magique revient sur admin.html avec #access_token=… */
function captureSessionFromHash() {
  if (!location.hash || location.hash.indexOf("access_token=") === -1) return;
  const params = new URLSearchParams(location.hash.slice(1));
  const accessToken = params.get("access_token");
  if (!accessToken) return;
  const expiresIn = parseInt(params.get("expires_in") || "3600", 10);
  saveSession({
    access_token: accessToken,
    refresh_token: params.get("refresh_token") || null,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn
  });
  history.replaceState(null, "", location.pathname + location.search);
}

async function refreshSession(session) {
  if (!session || !session.refresh_token || !SUPABASE_READY) return null;
  try {
    const res = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.access_token) return null;
    const fresh = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || session.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600)
    };
    saveSession(fresh);
    return fresh;
  } catch (e) { return null; }
}

async function ensureSession() {
  let session = loadSession();
  if (!session || !session.access_token) return null;
  if (session.expires_at && session.expires_at < Math.floor(Date.now() / 1000) + 30) {
    session = await refreshSession(session);
    if (!session) { clearSession(); return null; }
  }
  return session;
}

function authHeaders(session, extra) {
  return Object.assign(
    {
      apikey: SUPABASE_ANON_KEY,
      Authorization: "Bearer " + session.access_token
    },
    extra || {}
  );
}

/* ---------- appels API ---------- */
async function fetchListings(session, status) {
  const url = SUPABASE_URL + "/rest/v1/listings?status=eq." + status +
    "&order=created_at.desc";
  const res = await fetch(url, { headers: authHeaders(session), cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function patchStatus(session, id, status) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/listings?id=eq." + encodeURIComponent(id), {
    method: "PATCH",
    headers: authHeaders(session, {
      "Content-Type": "application/json",
      Prefer: "return=minimal"
    }),
    body: JSON.stringify({ status: status })
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
}

async function deleteListing(session, id) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/listings?id=eq." + encodeURIComponent(id), {
    method: "DELETE",
    headers: authHeaders(session, { Prefer: "return=minimal" })
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
}

/* ---------- affichage ---------- */
function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function listingCard(l, actionsHtml) {
  const photo = l.photo_url
    ? `<img class="listing-thumb" src="${esc(l.photo_url)}" alt="" loading="lazy">`
    : `<div class="listing-thumb listing-thumb-empty">س</div>`;
  const wa = "https://wa.me/" + String(l.whatsapp || "").replace(/\D/g, "");
  return `<article class="listing-row" data-id="${esc(l.id)}">
    ${photo}
    <div class="listing-info">
      <h3>${esc(l.title)}</h3>
      <p class="listing-meta">${esc(CAT_LABEL[l.category] || l.category)} · ${esc(l.city)} · <strong>${esc(l.price || "")}</strong></p>
      <p class="listing-desc">${esc(l.description || "")}</p>
      <p class="listing-meta">WhatsApp : <a href="${wa}" target="_blank" rel="noopener">${esc(l.whatsapp || "")}</a>
      ${l.created_at ? " · déposée le " + esc(formatDate(l.created_at)) : ""}</p>
      <div class="admin-actions">${actionsHtml}</div>
    </div>
  </article>`;
}

async function renderPanel() {
  const session = await ensureSession();
  if (!session) { showLogin(); return; }
  $("loginCard").classList.add("hidden");
  $("panelCard").classList.remove("hidden");
  $("sessionInfo").textContent = "Connectée — file de validation";
  setStatus("panelStatus", "Chargement des annonces…", "info");
  try {
    const pending = await fetchListings(session, "pending");
    const published = await fetchListings(session, "approved");

    $("pendingCount").textContent = pending.length ? "(" + pending.length + ")" : "";
    $("publishedCount").textContent = published.length ? "(" + published.length + ")" : "";

    $("pendingList").innerHTML = pending.map(l => listingCard(l,
      `<button class="btn-small approve" type="button" data-action="approve" data-id="${esc(l.id)}">✓ Valider et publier</button>
       <button class="btn-small danger" type="button" data-action="reject" data-id="${esc(l.id)}">✗ Refuser</button>`
    )).join("");
    $("noPending").classList.toggle("hidden", pending.length > 0);

    $("publishedList").innerHTML = published.map(l => listingCard(l,
      `<button class="btn-small" type="button" data-action="unpublish" data-id="${esc(l.id)}">Retirer du site</button>
       <button class="btn-small danger" type="button" data-action="delete" data-id="${esc(l.id)}">Supprimer définitivement</button>`
    )).join("");
    $("noPublished").classList.toggle("hidden", published.length > 0);

    setStatus("panelStatus", "", "");
  } catch (e) {
    setStatus("panelStatus",
      "Impossible de charger les annonces. Ta session a peut-être expiré : déconnecte-toi et redemande un lien de connexion.",
      "err");
  }
}

function showLogin() {
  $("panelCard").classList.add("hidden");
  $("loginCard").classList.remove("hidden");
}

/* ---------- actions valider / refuser / retirer / supprimer ---------- */
document.addEventListener("click", async e => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const session = await ensureSession();
  if (!session) { showLogin(); return; }
  const id = btn.dataset.id;
  const action = btn.dataset.action;
  if (action === "delete" &&
      !confirm("Supprimer définitivement cette annonce ? Cette action est irréversible.")) return;
  btn.disabled = true;
  try {
    if (action === "approve") await patchStatus(session, id, "approved");
    else if (action === "reject" || action === "unpublish") await patchStatus(session, id, "rejected");
    else if (action === "delete") await deleteListing(session, id);
    await renderPanel();
    setStatus("panelStatus",
      action === "approve" ? "Annonce validée : elle est maintenant visible sur le site. ✅" :
      action === "delete" ? "Annonce supprimée." : "Annonce retirée du site.",
      "ok");
  } catch (err) {
    btn.disabled = false;
    setStatus("panelStatus", "L'action a échoué. Réessaie, ou reconnecte-toi avec un nouveau lien.", "err");
  }
});

/* ---------- connexion par lien magique ---------- */
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("loginEmail").value.trim();
  if (!SUPABASE_READY) {
    setStatus("loginStatus",
      "La connexion n'est pas encore configurée (config.js contient encore les valeurs d'exemple).",
      "err");
    return;
  }
  $("loginBtn").disabled = true;
  setStatus("loginStatus", "Envoi du lien de connexion…", "info");
  try {
    const res = await fetch(
      SUPABASE_URL + "/auth/v1/otp?redirect_to=" + encodeURIComponent(ADMIN_REDIRECT),
      {
        method: "POST",
        headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email,
          create_user: true,
          options: { email_redirect_to: ADMIN_REDIRECT }
        })
      }
    );
    if (!res.ok) throw new Error("HTTP " + res.status);
    setStatus("loginStatus",
      "Lien envoyé à " + email + " 📩 Ouvre ton e-mail et clique sur le lien pour arriver ici connectée. (Pense à vérifier les spams.)",
      "ok");
  } catch (err) {
    setStatus("loginStatus", "L'envoi du lien a échoué. Vérifie l'adresse e-mail et réessaie.", "err");
  } finally {
    $("loginBtn").disabled = false;
  }
});

$("logoutBtn").addEventListener("click", () => {
  clearSession();
  showLogin();
  setStatus("loginStatus", "Tu es déconnectée de cet appareil.", "info");
});
$("refreshBtn").addEventListener("click", renderPanel);

/* ---------- ajout manuel (publication directe) ---------- */
function sanitizeFileName(name) {
  return String(name || "photo")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "photo";
}
function normalizeWhatsapp(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("00212")) d = d.slice(2);
  else if (d.startsWith("0")) d = "212" + d.slice(1);
  return d;
}

$("manualForm").addEventListener("submit", async e => {
  e.preventDefault();
  const session = await ensureSession();
  if (!session) { showLogin(); return; }
  const v = id => $(id).value.trim();
  const file = $("mPhoto").files && $("mPhoto").files[0];
  if (file && file.size > MAX_PHOTO_BYTES) {
    setStatus("manualStatus", "Photo trop lourde (plus de 5 Mo). Choisis une photo plus légère.", "err");
    return;
  }
  $("manualBtn").disabled = true;
  setStatus("manualStatus", "Publication en cours…", "info");
  try {
    let photoUrl = null;
    if (file) {
      const path = Date.now() + "-" + sanitizeFileName(file.name);
      const up = await fetch(
        SUPABASE_URL + "/storage/v1/object/listing-photos/" + encodeURIComponent(path),
        {
          method: "POST",
          headers: authHeaders(session, { "Content-Type": file.type || "application/octet-stream" }),
          body: file
        }
      );
      if (!up.ok) throw new Error("upload HTTP " + up.status);
      photoUrl = SUPABASE_URL + "/storage/v1/object/public/listing-photos/" + path;
    }
    const res = await fetch(SUPABASE_URL + "/rest/v1/listings", {
      method: "POST",
      headers: authHeaders(session, {
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      }),
      body: JSON.stringify({
        category: v("mCategory"),
        city: v("mCity"),
        title: v("mTitle"),
        price: v("mPrice"),
        description: v("mDescription") || null,
        whatsapp: normalizeWhatsapp(v("mWhatsapp")),
        photo_url: photoUrl,
        status: "approved"
      })
    });
    if (!res.ok) throw new Error("insert HTTP " + res.status);
    e.target.reset();
    await renderPanel();
    setStatus("manualStatus", "Annonce publiée sur le site. ✅", "ok");
  } catch (err) {
    setStatus("manualStatus", "La publication a échoué. Réessaie, ou reconnecte-toi avec un nouveau lien.", "err");
  } finally {
    $("manualBtn").disabled = false;
  }
});

/* ---------- démarrage ---------- */
captureSessionFromHash();
renderPanel();
