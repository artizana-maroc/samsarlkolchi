/* Samsar Lekolchi — app.js
   - Loads listings from listings.json (fetch) — empty = honest empty state
     listings.json is the ONLY data source; it is edited via /admin.html
     (GitHub API) or directly in the GitHub repo.
   - Search + city + category filters
   - FR / AR (Darija) toggle with RTL
   - "Déposer une annonce" form -> WhatsApp to the platform number
*/
const PLATFORM_WHATSAPP = "212708960628"; // Emma's platform/seller number
let LISTINGS = []; // filled by loadListings() from listings.json

const I18N = {
  fr: {
    nav_listings:"Annonces", nav_how:"Comment ça marche", nav_pro:"Pro", nav_post:"Déposer une annonce",
    hero_eyebrow:"Rissani · Merzouga · Erfoud",
    hero_title:"Samsar Lekolchi — tout, en un seul endroit",
    hero_sub:"Immobilier, voitures et services à Rissani, Merzouga et Erfoud. Tu trouves, tu contactes directement sur WhatsApp — sans intermédiaire caché.",
    hero_cta_browse:"Voir les annonces", hero_cta_post:"Déposer gratuitement",
    cat_all:"Tout", cat_immobilier:"Immobilier", cat_voitures:"Voitures", cat_services:"Services",
    listings_title:"Les annonces", search_ph:"Rechercher… (ex. appartement, voiture, plombier)", city_all:"Toutes les villes",
    empty_title:"Les premières annonces arrivent",
    empty_text:"La plateforme ouvre à Rissani, Merzouga et Erfoud. Sois parmi les premiers : dépose la tienne gratuitement, les clients te contactent directement sur WhatsApp.",
    empty_cta:"Déposer mon annonce gratuitement",
    no_result:"Aucune annonce ne correspond à ta recherche pour le moment.",
    wa_contact:"Contacter sur WhatsApp",
    how_title:"Comment ça marche",
    how1_t:"Tu déposes", how1_p:"Remplis le formulaire en bas de page : catégorie, ville, prix, photos. Ton annonce part directement sur le WhatsApp de la plateforme pour validation.",
    how2_t:"Le client te contacte", how2_p:"Chaque annonce a son propre bouton WhatsApp : le client parle directement avec le vendeur ou l'artisan, sans passer par un bureau.",
    how3_t:"La commission est protégée", how3_p:"Le samsar qui a amené le client est enregistré. Sa commission est tracée et respectée — c'est la règle de la maison.",
    protect_t:"« J'ai amené ce client » — la commission protégée",
    protect_p:"Tu es samsar et tu présentes un client pour une annonce ? Déclare-le : la plateforme enregistre que ce client vient de toi. Si l'affaire se conclut, ta commission est due et prouvée — fini les clients « oubliés » et les commissions qui disparaissent.",
    pro_eyebrow:"Pour les professionnels", pro_per:"/ mois",
    pro_f1:"Annonces illimitées", pro_f2:"Annonces mises en avant dans les résultats", pro_f3:"Suivi de tes clients et de tes commissions", pro_f4:"Badge professionnel de confiance",
    pro_cta:"Je veux l'offre Pro sur WhatsApp",
    form_title:"Déposer une annonce — gratuit",
    form_intro:"Remplis ce formulaire : il s'ouvrira dans WhatsApp avec ton annonce déjà écrite, prête à envoyer à la plateforme.",
    f_cat:"Catégorie", f_city:"Ville", f_title:"Titre de l'annonce", f_price:"Prix", f_phone:"Ton numéro WhatsApp", f_desc:"Description", f_submit:"Envoyer via WhatsApp",
    footer_line:"Immobilier, voitures et services à Rissani, Merzouga et Erfoud.",
    footer_small:"Contact direct par WhatsApp sur chaque annonce. Commission du samsar protégée.",
    lang_btn:"عربي"
  },
  ar: {
    nav_listings:"الإعلانات", nav_how:"كيفاش كتخدم", nav_pro:"برو", nav_post:"حط إعلان",
    hero_eyebrow:"الريصاني · مرزوكة · أرفود",
    hero_title:"سمسار لكلشي — كلشي فبلاصة وحدة",
    hero_sub:"العقار، الطوموبيلات والخدمات فالريصاني ومرزوكة وأرفود. كتلقى، وكتواصل مباشرة فواتساب — بلا وسطاء مخفيين.",
    hero_cta_browse:"شوف الإعلانات", hero_cta_post:"حط إعلانك فابور",
    cat_all:"كلشي", cat_immobilier:"العقار", cat_voitures:"الطوموبيلات", cat_services:"الخدمات",
    listings_title:"الإعلانات", search_ph:"قلّب… (مثال: دار، طوموبيل، بلومبي)", city_all:"كل المدن",
    empty_title:"الإعلانات الأولى جاية فالطريق",
    empty_text:"المنصة كتفتح فالريصاني ومرزوكة وأرفود. كون من الأوائل: حط إعلانك فابور، والكليان يتواصل معاك مباشرة فواتساب.",
    empty_cta:"نحط إعلاني فابور",
    no_result:"حتى إعلان ما كيوافق البحث ديالك دابا.",
    wa_contact:"تواصل فواتساب",
    how_title:"كيفاش كتخدم",
    how1_t:"كتـحط الإعلان", how1_p:"عمّر الاستمارة لتحت: الصنف، المدينة، الثمن، التصاور. إعلانك كيمشي مباشرة لواتساب المنصة باش يتصادق عليه.",
    how2_t:"الكليان كيتواصل معاك", how2_p:"كل إعلان عندو زر واتساب خاص بيه: الكليان كيهضر مباشرة مع البائع ولا الحرفي، بلا ما يدوز من مكتب.",
    how3_t:"العمولة محمية", how3_p:"السمسار اللي جاب الكليان كيتسجل. العمولة ديالو كتبقى متبعة ومحترمة — هادي هي قاعدة الدار.",
    protect_t:"« أنا اللي جبت هاد الكليان » — العمولة المحمية",
    protect_p:"نتا سمسار وقدمتي كليان لإعلان؟ صرّح بيه: المنصة كتسجل بلي هاد الكليان جا من عندك. إلا تسدات الصفقة، العمولة ديالك واجبة ومثبتة — سالينا من الكليان « المنسي » والعمولات اللي كتضيع.",
    pro_eyebrow:"للمحترفين", pro_per:"/ الشهر",
    pro_f1:"إعلانات بلا حدود", pro_f2:"إعلانات مبرزة فالنتائج", pro_f3:"تتبع الكليان والعمولات ديالك", pro_f4:"شارة ثقة للمحترفين",
    pro_cta:"بغيت عرض برو فواتساب",
    form_title:"حط إعلان — فابور",
    form_intro:"عمّر هاد الاستمارة: غادي تفتح فواتساب وإعلانك مكتوب واجد باش تصيفطو للمنصة.",
    f_cat:"الصنف", f_city:"المدينة", f_title:"عنوان الإعلان", f_price:"الثمن", f_phone:"رقم واتساب ديالك", f_desc:"الوصف", f_submit:"صيفط عبر واتساب",
    footer_line:"العقار، الطوموبيلات والخدمات فالريصاني ومرزوكة وأرفود.",
    footer_small:"تواصل مباشرة فواتساب فكل إعلان. عمولة السمسار محمية.",
    lang_btn:"Français"
  }
};
const CAT_LABEL = { immobilier:{fr:"Immobilier",ar:"العقار"}, voitures:{fr:"Voitures",ar:"الطوموبيلات"}, services:{fr:"Services",ar:"الخدمات"} };
const CAT_INITIAL = { immobilier:"S", voitures:"S", services:"S" };
let lang = "fr", activeCat = "all";

function t(k){ return (I18N[lang] && I18N[lang][k]) || I18N.fr[k] || k; }

function applyLang(){
  document.documentElement.lang = lang === "ar" ? "ar" : "fr";
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el=>{ el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el=>{ el.placeholder = t(el.dataset.i18nPh); });
  document.getElementById("langToggle").textContent = t("lang_btn");
  render();
}

function matches(l){
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const city = document.getElementById("cityFilter").value;
  if (activeCat !== "all" && l.category !== activeCat) return false;
  if (city !== "all" && l.city !== city) return false;
  if (q && !(l.title+" "+l.description+" "+l.city+" "+(CAT_LABEL[l.category]?.fr||"")).toLowerCase().includes(q)) return false;
  return true;
}

function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function render(){
  const grid = document.getElementById("listingsGrid");
  const empty = document.getElementById("emptyState");
  const items = LISTINGS.filter(matches);
  grid.innerHTML = items.map(l=>{
    const wa = "https://wa.me/" + String(l.whatsapp||"").replace(/\D/g,"") +
      "?text=" + encodeURIComponent((lang==="ar"?"سلام! شفت الإعلان ديالك فسمسار لكلشي: ":"Bonjour ! J'ai vu votre annonce sur Samsar Lekolchi : ") + l.title);
    const photo = l.photo ? `<img src="${esc(l.photo)}" alt="" loading="lazy" onerror="this.parentNode.textContent='س'">` : "س";
    return `<article class="card">
      <div class="card-photo">${photo}</div>
      <div class="card-body">
        <div class="card-meta"><span class="tag">${esc(CAT_LABEL[l.category]?.[lang]||l.category)}</span><span class="tag city">${esc(l.city)}</span></div>
        <h3>${esc(l.title)}</h3><p class="card-price">${esc(l.price)}</p><p class="card-desc">${esc(l.description||"")}</p>
        <a class="btn-wa" href="${wa}" target="_blank" rel="noopener">${t("wa_contact")}</a>
      </div></article>`;
  }).join("");
  if (items.length === 0){
    empty.classList.remove("hidden");
    if (LISTINGS.length > 0)
      empty.querySelector("p").textContent = t("no_result");
  } else empty.classList.add("hidden");
}

/* Load listings.json — graceful empty state if the fetch fails
   (offline preview, file missing, invalid JSON, etc.). */
async function loadListings(){
  try {
    const res = await fetch("listings.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (Array.isArray(data)) LISTINGS = data;
  } catch (e) {
    LISTINGS = [];
  }
  render();
}

document.getElementById("searchInput").addEventListener("input", render);
document.getElementById("cityFilter").addEventListener("change", render);
document.querySelectorAll(".chip").forEach(ch=>ch.addEventListener("click", ()=>{
  document.querySelectorAll(".chip").forEach(c=>c.classList.remove("active"));
  ch.classList.add("active"); activeCat = ch.dataset.cat; render();
}));
document.querySelectorAll("[data-cat-link]").forEach(a=>a.addEventListener("click", ()=>{
  const cat = a.dataset.catLink;
  document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active", c.dataset.cat===cat));
  activeCat = cat; render();
}));
document.getElementById("langToggle").addEventListener("click", ()=>{ lang = lang==="fr" ? "ar" : "fr"; applyLang(); });

/* Pro -> WhatsApp */
document.getElementById("proWhatsapp").href = "https://wa.me/" + PLATFORM_WHATSAPP +
  "?text=" + encodeURIComponent("Bonjour ! Je suis intéressé par l'offre Samsar Lekolchi Pro (199 DH/mois) sur samsarlkolchi.com. Pouvez-vous m'expliquer comment l'activer ?");

/* Post form -> WhatsApp to platform number */
document.getElementById("postForm").addEventListener("submit", e=>{
  e.preventDefault();
  const v = id => document.getElementById(id).value.trim();
  const msg = [
    "Nouvelle annonce — Samsar Lekolchi (samsarlkolchi.com)", "",
    "Catégorie : " + v("fCategory"), "Ville : " + v("fCity"),
    "Titre : " + v("fTitle"), "Prix : " + v("fPrice"),
    "Mon WhatsApp : " + v("fPhone"), "Description : " + (v("fDesc") || "—")
  ].join("\n");
  window.open("https://wa.me/" + PLATFORM_WHATSAPP + "?text=" + encodeURIComponent(msg), "_blank");
});

applyLang();
loadListings();
