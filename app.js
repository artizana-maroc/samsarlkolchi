/* Samsar Lekolchi — app.js (v6 ultra premium plus — same Supabase logic as v3)
   - Loads APPROVED listings from Supabase REST (see config.js).
     Empty / unreachable = honest empty state.
   - Search + city + category filters
   - FR / AR (Darija) toggle with RTL
   - "Déposer une annonce" form: the seller submits the listing AND
     the photo themselves. Photo -> Supabase Storage bucket
     "listing-photos"; listing row inserted with status "pending".
     Emma validates in /admin.html before it appears on the site.
   - Pro button + per-listing contact buttons still open WhatsApp.
*/
const PLATFORM_WHATSAPP = "212708960628"; // Emma's platform/seller number
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
let LISTINGS = []; // filled by loadListings() from Supabase
let LISTINGS_LOADED = false;

const SUPABASE_READY =
  typeof SUPABASE_URL === "string" &&
  SUPABASE_URL.indexOf("YOUR-PROJECT") === -1 &&
  typeof SUPABASE_ANON_KEY === "string" &&
  SUPABASE_ANON_KEY.indexOf("YOUR-ANON") === -1;

function supabaseHeaders(extra) {
  return Object.assign(
    {
      apikey: SUPABASE_ANON_KEY,
      Authorization: "Bearer " + SUPABASE_ANON_KEY
    },
    extra || {}
  );
}

const I18N = {
  fr: {
    nav_listings:"Annonces", nav_cats:"Catégories", nav_how:"Comment ça marche", nav_pro:"Pro", nav_post:"Déposer une annonce",
    hero_tagline:"Tout se vend. Partout au Maroc.", hero_search_btn:"Chercher", free_word:"Gratuit", featured:"À la une",
    trust1_t:"Partout au Maroc", trust1_p:"De Tanger à Dakhla, toutes les villes",
    trust2_t:"Validation avant publication", trust2_p:"Chaque annonce est vérifiée par la plateforme",
    trust3_t:"Contact WhatsApp direct", trust3_p:"Tu parles au vendeur, sans intermédiaire",
    trust4_t:"Commission protégée", trust4_p:"Le samsar qui amène le client est enregistré",
    cats_eyebrow:"Tout doit être dedans", cats_title:"Explore les catégories",
    cats_sub:"Une seule plateforme pour tout vendre et tout trouver, dans tout le Maroc.",
    listings_eyebrow:"Le souk, en ligne",
    listings_sub:"Chaque annonce est validée avant publication. Contact direct avec le vendeur sur WhatsApp.",
    how_eyebrow:"Simple comme au souk", how_caption:"Le samsar d'hier, la plateforme d'aujourd'hui.",
    form_eyebrow:"À toi de vendre",
    hero_eyebrow:"Partout au Maroc",
    hero_title:"Samsar Lekolchi — tout, en un seul endroit",
    hero_sub:"Immobilier, voitures, services, emploi… tout, partout au Maroc. Tu trouves, tu contactes directement sur WhatsApp — sans intermédiaire caché.",
    hero_cta_browse:"Voir les annonces", hero_cta_post:"Déposer gratuitement",
    cat_all:"Tout", cat_immobilier:"Immobilier", cat_voitures:"Voitures", cat_services:"Services", cat_emploi:"Emploi", cat_electronique:"Électronique & Téléphones", cat_maison:"Meubles & Maison", cat_mariage:"Mariage & Fêtes", cat_animaux:"Animaux", cat_agriculture:"Agriculture", cat_mode:"Vêtements & Mode", cat_autre:"Autre",
    listings_title:"Les annonces", search_ph:"Rechercher… (ex. appartement, voiture, plombier)", city_all:"Toutes les villes",
    empty_title:"Les premières annonces arrivent",
    empty_text:"La plateforme ouvre partout au Maroc. Sois parmi les premiers : dépose la tienne gratuitement, les clients te contactent directement sur WhatsApp.",
    empty_cta:"Déposer mon annonce gratuitement",
    no_result:"Aucune annonce ne correspond à ta recherche pour le moment.",
    wa_contact:"Contacter sur WhatsApp",
    how_title:"Comment ça marche",
    how1_t:"Tu déposes", how1_p:"Remplis le formulaire en bas de page : catégorie, ville, prix et photo. Ton annonce arrive directement à la plateforme et elle est publiée après validation.",
    how2_t:"Le client te contacte", how2_p:"Chaque annonce a son propre bouton WhatsApp : le client parle directement avec le vendeur ou l'artisan, sans passer par un bureau.",
    how3_t:"La commission est protégée", how3_p:"Le samsar qui a amené le client est enregistré. Sa commission est tracée et respectée — c'est la règle de la maison.",
    protect_t:"« J'ai amené ce client » — la commission protégée",
    protect_p:"Tu es samsar et tu présentes un client pour une annonce ? Déclare-le : la plateforme enregistre que ce client vient de toi. Si l'affaire se conclut, ta commission est due et prouvée — fini les clients « oubliés » et les commissions qui disparaissent.",
    pro_eyebrow:"Pour les professionnels", pro_per:"/ mois",
    pro_f1:"Annonces illimitées", pro_f2:"Annonces mises en avant dans les résultats", pro_f3:"Suivi de tes clients et de tes commissions", pro_f4:"Badge professionnel de confiance",
    pro_cta:"Je veux l'offre Pro sur WhatsApp",
    form_title:"Déposer une annonce — gratuit",
    form_intro:"Remplis ce formulaire et ajoute une photo : ton annonce apparaîtra sur le site après validation.",
    f_cat:"Catégorie", f_city:"Ville", f_city_ph:"Ex. Casablanca, Agadir, Rissani…", f_title:"Titre de l'annonce", f_price:"Prix", f_phone:"Ton numéro WhatsApp", f_desc:"Description",
    f_photo:"Photo de ton annonce",
    f_photo_help:"Ajoute une photo claire — les annonces avec photo se vendent beaucoup plus vite. (5 Mo maximum)",
    f_submit:"Envoyer mon annonce",
    f_sending:"Envoi de ton annonce…",
    f_success:"Annonce reçue ! Elle apparaîtra sur le site après validation.",
    f_error:"L'envoi a échoué. Réessaie dans un moment, ou contacte-nous sur WhatsApp.",
    f_photo_too_big:"Photo trop lourde (plus de 5 Mo). Choisis une photo plus légère.",
    footer_line:"Immobilier, voitures, services, emploi… tout, partout au Maroc.",
    footer_small:"Contact direct par WhatsApp sur chaque annonce. Commission du samsar protégée.",
    exp_eyebrow:"L'expérience Samsar", exp_title:"Le souk du Maroc, élevé au rang d'art",
    exp_sub:"La confiance du samsar d'hier, la puissance du digital d'aujourd'hui — une plateforme pensée comme une maison de luxe, au service de tout le Maroc.",
    exp1_t:"Une seule adresse pour tout", exp1_p:"Immobilier, voitures, services, emploi et bien plus — onze univers réunis sous un même toit doré.",
    exp2_t:"La parole donnée, protégée", exp2_p:"Chaque client amené par un samsar est enregistré : sa commission est tracée et respectée.",
    exp3_t:"Le contact, sans détour", exp3_p:"Un bouton WhatsApp sur chaque annonce : tu parles directement au vendeur, où que tu sois au Maroc.",
    faq_eyebrow:"Questions fréquentes", faq_title:"Tout ce qu'il faut savoir",
    faq1_q:"Déposer une annonce, c'est vraiment gratuit ?", faq1_a:"Oui, déposer une annonce est gratuit : tu remplis le formulaire, tu ajoutes ta photo, et ton annonce est publiée après validation. L'offre Pro à 199 DH/mois est optionnelle, pour les professionnels qui veulent plus de visibilité.",
    faq2_q:"Pourquoi mon annonce n'apparaît pas tout de suite ?", faq2_a:"Chaque annonce est vérifiée par la plateforme avant publication. C'est ce qui protège les acheteurs — et la réputation des vendeurs sérieux. Dès qu'elle est validée, elle apparaît sur le site.",
    faq3_q:"Comment la commission du samsar est-elle protégée ?", faq3_a:"Le samsar qui amène un client le déclare : la plateforme enregistre que ce client vient de lui. Si l'affaire se conclut, sa commission est due et prouvée — fini les clients « oubliés ».",
    faq4_q:"C'est pour quelles villes ?", faq4_a:"Pour tout le Maroc, de Tanger à Dakhla. Tu écris simplement ta ville dans le formulaire, et les acheteurs peuvent filtrer les annonces par ville.",
    faq5_q:"Comment je contacte un vendeur ?", faq5_a:"Chaque annonce a son bouton WhatsApp : un clic et tu parles directement au vendeur ou à l'artisan, sans intermédiaire caché.",
    cities_eyebrow:"De Tanger à Dakhla", cities_title:"Partout au Maroc",
    cities_sub:"Choisis ta ville et découvre les annonces près de chez toi — ou dépose la tienne, où que tu sois.",
    footer_q_t:"Une question ? Écris-nous", footer_q_p:"On te répond directement sur WhatsApp.", footer_q_cta:"Écrire sur WhatsApp",
    lang_btn:"عربي"
  },
  ar: {
    nav_listings:"الإعلانات", nav_cats:"الأصناف", nav_how:"كيفاش كتخدم", nav_pro:"برو", nav_post:"حط إعلان",
    hero_tagline:"كلشي كيتباع، في المغرب كامل", hero_search_btn:"قلّب", free_word:"فابور", featured:"مميز",
    trust1_t:"في المغرب كامل", trust1_p:"من طنجة للداخلة، كل المدن",
    trust2_t:"المصادقة قبل النشر", trust2_p:"كل إعلان كيتراجع من طرف المنصة",
    trust3_t:"تواصل مباشر فواتساب", trust3_p:"كتهضر مع البائع، بلا وسيط",
    trust4_t:"العمولة محمية", trust4_p:"السمسار اللي جاب الكليان كيتسجل",
    cats_eyebrow:"كلشي خاصو يكون هنا", cats_title:"اكتشف الأصناف",
    cats_sub:"منصة وحدة باش تبيع كلشي وتلقى كلشي، في المغرب كامل.",
    listings_eyebrow:"السوق، أونلاين",
    listings_sub:"كل إعلان كيتصادق عليه قبل النشر. تواصل مباشرة مع البائع فواتساب.",
    how_eyebrow:"ساهلة بحال السوق", how_caption:"سمسار البارح، منصة اليوم.",
    form_eyebrow:"دورك تبيع",
    hero_eyebrow:"في جميع أنحاء المغرب",
    hero_title:"سمسار لكلشي — كلشي فبلاصة وحدة",
    hero_sub:"العقارات، السيارات، الخدمات، الشغل… كلشي، في جميع أنحاء المغرب. كتلقى، وكتواصل مباشرة فواتساب — بلا وسطاء مخفيين.",
    hero_cta_browse:"شوف الإعلانات", hero_cta_post:"حط إعلانك فابور",
    cat_all:"كلشي", cat_immobilier:"العقارات", cat_voitures:"السيارات", cat_services:"الخدمات", cat_emploi:"الشغل", cat_electronique:"الإلكترونيك والهواتف", cat_maison:"الأثاث والدار", cat_mariage:"العرس والحفلات", cat_animaux:"الحيوانات", cat_agriculture:"الفلاحة", cat_mode:"الملابس والموضة", cat_autre:"أخرى",
    listings_title:"الإعلانات", search_ph:"قلّب… (مثال: دار، طوموبيل، بلومبي)", city_all:"كل المدن",
    empty_title:"الإعلانات الأولى جاية فالطريق",
    empty_text:"المنصة كتفتح في جميع أنحاء المغرب. كون من الأوائل: حط إعلانك فابور، والكليان يتواصل معاك مباشرة فواتساب.",
    empty_cta:"نحط إعلاني فابور",
    no_result:"حتى إعلان ما كيوافق البحث ديالك دابا.",
    wa_contact:"تواصل فواتساب",
    how_title:"كيفاش كتخدم",
    how1_t:"كتـحط الإعلان", how1_p:"عمّر الاستمارة لتحت: الصنف، المدينة، الثمن، وزيد تصويرة. إعلانك كيوصل مباشرة للمنصة، وكيتـنشر بعد ما يتصادق عليه.",
    how2_t:"الكليان كيتواصل معاك", how2_p:"كل إعلان عندو زر واتساب خاص بيه: الكليان كيهضر مباشرة مع البائع ولا الحرفي، بلا ما يدوز من مكتب.",
    how3_t:"العمولة محمية", how3_p:"السمسار اللي جاب الكليان كيتسجل. العمولة ديالو كتبقى متبعة ومحترمة — هادي هي قاعدة الدار.",
    protect_t:"« أنا اللي جبت هاد الكليان » — العمولة المحمية",
    protect_p:"نتا سمسار وقدمتي كليان لإعلان؟ صرّح بيه: المنصة كتسجل بلي هاد الكليان جا من عندك. إلا تسدات الصفقة، العمولة ديالك واجبة ومثبتة — سالينا من الكليان « المنسي » والعمولات اللي كتضيع.",
    pro_eyebrow:"للمحترفين", pro_per:"/ الشهر",
    pro_f1:"إعلانات بلا حدود", pro_f2:"إعلانات مبرزة فالنتائج", pro_f3:"تتبع الكليان والعمولات ديالك", pro_f4:"شارة ثقة للمحترفين",
    pro_cta:"بغيت عرض برو فواتساب",
    form_title:"حط إعلان — فابور",
    form_intro:"عمّر هاد الاستمارة وزيد تصويرة: إعلانك غادي يبان فالموقع بعد المصادقة عليه.",
    f_cat:"الصنف", f_city:"المدينة", f_city_ph:"مثال: الدار البيضاء، أكادير، الريصاني…", f_title:"عنوان الإعلان", f_price:"الثمن", f_phone:"رقم واتساب ديالك", f_desc:"الوصف",
    f_photo:"تصويرة الإعلان ديالك",
    f_photo_help:"زيد تصويرة واضحة — الإعلانات بالتصاور كيتباعو بسرعة. (5 ميغا كحد أقصى)",
    f_submit:"صيفط إعلاني",
    f_sending:"كنصيفطو إعلانك…",
    f_success:"توصلنا بإعلانك! غادي يبان فالموقع بعد المصادقة عليه.",
    f_error:"وقع مشكل فالإرسال. عاود المحاولة، ولا تواصل معانا فواتساب.",
    f_photo_too_big:"التصويرة ثقيلة بزاف (كثر من 5 ميغا). اختار تصويرة أخف.",
    footer_line:"العقارات، السيارات، الخدمات، الشغل… كلشي، في جميع أنحاء المغرب.",
    footer_small:"تواصل مباشرة فواتساب فكل إعلان. عمولة السمسار محمية.",
    exp_eyebrow:"تجربة السمسار", exp_title:"سوق المغرب، في أبهى صورة",
    exp_sub:"ثقة سمسار البارح وقوة الديجيتال ديال اليوم — منصة مصممة بحال دار فاخرة، في خدمة المغرب كامل.",
    exp1_t:"عنوان واحد لكلشي", exp1_p:"العقارات، السيارات، الخدمات، الشغل وبزاف آخر — حداشر عالم مجموعين تحت سقف ذهبي واحد.",
    exp2_t:"الكلمة محمية", exp2_p:"كل كليان جابو سمسار كيتسجل: العمولة ديالو متبعة ومحترمة.",
    exp3_t:"التواصل بلا لف ودوران", exp3_p:"زر واتساب فكل إعلان: كتهضر مباشرة مع البائع، فين ما كنتي فالمغرب.",
    faq_eyebrow:"أسئلة شائعة", faq_title:"كلشي اللي خاصك تعرف",
    faq1_q:"واش تحط إعلان فابور بصح؟", faq1_a:"إيه، تحط إعلان فابور: كتعمّر الاستمارة، كتزيد تصويرتك، وإعلانك كيتـنشر بعد المصادقة. عرض برو بـ199 درهم فالشهر اختياري، للمحترفين اللي بغاو يبانو كثر.",
    faq2_q:"علاش إعلاني ما كيبانش مباشرة؟", faq2_a:"كل إعلان كيتراجع من طرف المنصة قبل النشر. هادا اللي كيحمي المشترين — وسمعة البائعين الجديين. غير كيتصادق عليه، كيبان فالموقع.",
    faq3_q:"كيفاش عمولة السمسار محمية؟", faq3_a:"السمسار اللي جاب كليان كيصرّح بيه: المنصة كتسجل بلي هاد الكليان جا من عندو. إلا تسدات الصفقة، العمولة ديالو واجبة ومثبتة.",
    faq4_q:"لأي مدن هاد المنصة؟", faq4_a:"للمغرب كامل، من طنجة للداخلة. كتكتب غير مدينتك فالاستمارة، والمشترين يقدرو يقلبو الإعلانات بالمدينة.",
    faq5_q:"كيفاش نتواصل مع البائع؟", faq5_a:"كل إعلان عندو زر واتساب: كليك واحد وكتهضر مباشرة مع البائع ولا الحرفي، بلا وسطاء مخفيين.",
    cities_eyebrow:"من طنجة للداخلة", cities_title:"في المغرب كامل",
    cities_sub:"اختار مدينتك وشوف الإعلانات القريبة منك — ولا حط إعلانك، فين ما كنتي.",
    footer_q_t:"عندك سؤال؟ كتب لينا", footer_q_p:"كنجاوبوك مباشرة فواتساب.", footer_q_cta:"كتب فواتساب",
    lang_btn:"Français"
  }
};
const CAT_LABEL = {
  immobilier:{fr:"Immobilier",ar:"العقارات"},
  voitures:{fr:"Voitures",ar:"السيارات"},
  services:{fr:"Services",ar:"الخدمات"},
  emploi:{fr:"Emploi",ar:"الشغل"},
  electronique:{fr:"Électronique & Téléphones",ar:"الإلكترونيك والهواتف"},
  maison:{fr:"Meubles & Maison",ar:"الأثاث والدار"},
  mariage:{fr:"Mariage & Fêtes",ar:"العرس والحفلات"},
  animaux:{fr:"Animaux",ar:"الحيوانات"},
  agriculture:{fr:"Agriculture",ar:"الفلاحة"},
  mode:{fr:"Vêtements & Mode",ar:"الملابس والموضة"},
  autre:{fr:"Autre",ar:"أخرى"}
};
let lang = "fr", activeCat = "all";

function t(k){ return (I18N[lang] && I18N[lang][k]) || I18N.fr[k] || k; }

function applyLang(){
  document.documentElement.lang = lang === "ar" ? "ar" : "fr";
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el=>{ el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el=>{ el.placeholder = t(el.dataset.i18nPh); });
  document.getElementById("langToggle").textContent = t("lang_btn");
  document.querySelectorAll("[data-city-name]").forEach(el=>{ el.textContent = lang==="ar" ? el.dataset.ar : el.dataset.fr; });
  buildCityFilter();
  render();
}

/* City filter is built from the distinct cities actually present in the
   approved listings (nationwide scope — any Moroccan city can appear).
   With no listings yet, only "Toutes les villes" is shown. */
function buildCityFilter(){
  const sel = document.getElementById("cityFilter");
  const current = sel.value || "all";
  const seen = new Map(); // lowercase -> display form (first seen)
  LISTINGS.forEach(l=>{
    const c = String(l.city || "").trim();
    if (c && !seen.has(c.toLowerCase())) seen.set(c.toLowerCase(), c);
  });
  const cities = Array.from(seen.values()).sort((a,b)=>a.localeCompare(b, "fr"));
  sel.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "all"; allOpt.textContent = t("city_all");
  sel.appendChild(allOpt);
  cities.forEach(c=>{
    const o = document.createElement("option");
    o.value = c; o.textContent = c;
    sel.appendChild(o);
  });
  if (current !== "all" && !cities.some(c=>c.toLowerCase()===current.toLowerCase())) {
    const o = document.createElement("option"); o.value = current; o.textContent = current; sel.appendChild(o);
  }
  sel.value = current;
}

function matches(l){
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const city = document.getElementById("cityFilter").value;
  if (activeCat !== "all" && l.category !== activeCat) return false;
  if (city !== "all" && String(l.city||"").trim().toLowerCase() !== city.trim().toLowerCase()) return false;
  if (q && !(l.title+" "+(l.description||"")+" "+l.city+" "+(CAT_LABEL[l.category]?.fr||"")+" "+(CAT_LABEL[l.category]?.ar||"")+" "+(l.category||"")).toLowerCase().includes(q)) return false;
  return true;
}

function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function render(){
  const grid = document.getElementById("listingsGrid");
  const empty = document.getElementById("emptyState");
  const items = LISTINGS.filter(matches);
  grid.innerHTML = items.map((l,idx)=>{
    const wa = "https://wa.me/" + String(l.whatsapp||"").replace(/\D/g,"") +
      "?text=" + encodeURIComponent((lang==="ar"?"سلام! شفت الإعلان ديالك فسمسار لكلشي: ":"Bonjour ! J'ai vu votre annonce sur Samsar Lekolchi : ") + l.title);
    const photo = l.photo_url ? `<img src="${esc(l.photo_url)}" alt="" loading="lazy" onerror="this.remove()">` : "س";
    const badge = l.featured ? `<span class="featured-badge">★ ${t("featured")}</span>` : "";
    return `<article class="card${l.featured ? " featured" : ""}" data-listing-idx="${idx}" tabindex="0" role="button" aria-label="${esc(l.title)}">
      <div class="card-photo">${badge}${photo}</div>
      <div class="card-body">
        <div class="card-meta"><span class="tag">${esc(CAT_LABEL[l.category]?.[lang]||l.category)}</span><span class="tag city">${esc(l.city)}</span></div>
        <h3>${esc(l.title)}</h3><p class="card-price">${esc(l.price||"")}</p><p class="card-desc">${esc(l.description||"")}</p>
        <a class="btn-wa" href="${wa}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>${t("wa_contact")}</a>
      </div></article>`;
  }).join("");
  if (items.length === 0 && LISTINGS_LOADED){
    empty.classList.remove("hidden");
    empty.querySelector("p").textContent = LISTINGS.length > 0 ? t("no_result") : t("empty_text");
  } else empty.classList.add("hidden");
}

/* Load approved listings from Supabase — graceful empty state if the
   config placeholders are still in place or the fetch fails. */
async function loadListings(){
  if (!SUPABASE_READY) { LISTINGS = []; LISTINGS_LOADED = true; hideSkeleton(); render(); return; }
  try {
    const url = SUPABASE_URL + "/rest/v1/listings?status=eq.approved&order=featured.desc,created_at.desc";
    const ctrl = ("AbortController" in window) ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
    const res = await fetch(url, { headers: supabaseHeaders(), cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
    if (timer) clearTimeout(timer);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (Array.isArray(data)) LISTINGS = data;
  } catch (e) {
    LISTINGS = [];
  }
  LISTINGS_LOADED = true;
  hideSkeleton();
  buildCityFilter();
  render();
}

function hideSkeleton(){
  const sk = document.getElementById("skeletonGrid");
  if (sk) sk.classList.add("hidden");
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

/* Pro -> WhatsApp (unchanged) */
document.getElementById("proWhatsapp").href = "https://wa.me/" + PLATFORM_WHATSAPP +
  "?text=" + encodeURIComponent("Bonjour ! Je suis intéressé par l'offre Samsar Lekolchi Pro (199 DH/mois) sur samsarlkolchi.com. Pouvez-vous m'expliquer comment l'activer ?");

/* ---------- Deposit form: self-service via Supabase ---------- */
function setFormStatus(key, kind){
  const el = document.getElementById("formStatus");
  el.textContent = key ? t(key) : "";
  el.className = "form-status full" + (kind ? " " + kind : "");
}

function sanitizeFileName(name){
  return String(name || "photo")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "photo";
}

/* Moroccan numbers typed as 06… become 2126… so wa.me links work. */
function normalizeWhatsapp(raw){
  let d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("00212")) d = d.slice(2);
  else if (d.startsWith("0")) d = "212" + d.slice(1);
  return d;
}

/* Photo preview + size guard as soon as a file is chosen */
document.getElementById("fPhoto").addEventListener("change", e=>{
  const file = e.target.files && e.target.files[0];
  const preview = document.getElementById("photoPreview");
  setFormStatus("", "");
  if (!file) { preview.classList.add("hidden"); preview.removeAttribute("src"); return; }
  if (file.size > MAX_PHOTO_BYTES) {
    setFormStatus("f_photo_too_big", "err");
    e.target.value = "";
    preview.classList.add("hidden");
    preview.removeAttribute("src");
    return;
  }
  preview.src = URL.createObjectURL(file);
  preview.classList.remove("hidden");
});

document.getElementById("postForm").addEventListener("submit", async e=>{
  e.preventDefault();
  const v = id => document.getElementById(id).value.trim();
  const submitBtn = document.getElementById("postSubmit");
  const fileInput = document.getElementById("fPhoto");
  const file = fileInput.files && fileInput.files[0];

  if (file && file.size > MAX_PHOTO_BYTES) { setFormStatus("f_photo_too_big", "err"); return; }
  if (!SUPABASE_READY) { setFormStatus("f_error", "err"); return; }

  submitBtn.disabled = true;
  setFormStatus("f_sending", "info");
  try {
    let photoUrl = null;
    if (file) {
      const path = Date.now() + "-" + sanitizeFileName(file.name);
      const up = await fetch(
        SUPABASE_URL + "/storage/v1/object/listing-photos/" + encodeURIComponent(path),
        {
          method: "POST",
          headers: supabaseHeaders({ "Content-Type": file.type || "application/octet-stream" }),
          body: file
        }
      );
      if (!up.ok) throw new Error("upload HTTP " + up.status);
      photoUrl = SUPABASE_URL + "/storage/v1/object/public/listing-photos/" + path;
    }

    const res = await fetch(SUPABASE_URL + "/rest/v1/listings", {
      method: "POST",
      headers: supabaseHeaders({
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      }),
      body: JSON.stringify({
        category: v("fCategory"),
        city: v("fCity"),
        title: v("fTitle"),
        price: v("fPrice"),
        description: v("fDesc") || null,
        whatsapp: normalizeWhatsapp(v("fPhone")),
        photo_url: photoUrl,
        status: "pending"
      })
    });
    if (!res.ok) throw new Error("insert HTTP " + res.status);

    e.target.reset();
    const preview = document.getElementById("photoPreview");
    preview.classList.add("hidden");
    preview.removeAttribute("src");
    setFormStatus("f_success", "ok");
  } catch (err) {
    setFormStatus("f_error", "err");
  } finally {
    submitBtn.disabled = false;
  }
});

/* ---------- v4 premium: hero search + reveal on scroll ---------- */
const heroSearchForm = document.getElementById("heroSearchForm");
if (heroSearchForm) {
  heroSearchForm.addEventListener("submit", e => {
    e.preventDefault();
    const q = document.getElementById("heroSearch").value;
    const main = document.getElementById("searchInput");
    main.value = q;
    render();
    document.getElementById("annonces").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("heroSearch").addEventListener("input", e => {
    document.getElementById("searchInput").value = e.target.value;
    render();
  });
}
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
}

/* ---------- v5 ultra premium: header, progress, hero video, FAQ ---------- */
(function(){
  var header=document.getElementById("siteHeader");
  var bar=document.getElementById("scrollProgress");
  var heroInner=document.querySelector(".hero-inner");
  var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function onScroll(){
    var y=window.scrollY||0;
    if(header)header.classList.toggle("scrolled",y>40);
    if(bar){var max=document.documentElement.scrollHeight-window.innerHeight;
      bar.style.transform="scaleX("+(max>0?Math.min(1,y/max):0)+")";}
    if(heroInner&&!reduce&&y<window.innerHeight){
      heroInner.style.transform="translateY("+(y*0.18)+"px)";
      heroInner.style.opacity=String(Math.max(0.25,1-y/(window.innerHeight*1.1)));
    }
  }
  window.addEventListener("scroll",onScroll,{passive:true});onScroll();
  var video=document.getElementById("heroVideo");
  if(video){
    if(reduce){video.removeAttribute("autoplay");video.pause();}
    else if("IntersectionObserver" in window){
      new IntersectionObserver(function(es){es.forEach(function(en){
        if(en.isIntersecting){var p=video.play();if(p&&p.catch)p.catch(function(){});}
        else video.pause();
      });},{threshold:0.08}).observe(video);
    }
  }
  document.querySelectorAll(".faq-item").forEach(function(d){
    d.addEventListener("toggle",function(){
      if(d.open)document.querySelectorAll(".faq-item[open]").forEach(function(o){if(o!==d)o.open=false;});
    });
  });
  /* staggered reveal */
  document.querySelectorAll(".cat-grid .reveal,.trust-inner .reveal,.steps .reveal").forEach(function(el,i){
    el.style.transitionDelay=((i%6)*70)+"ms";
  });
})();


/* ---------- v6 ultra premium plus ---------- */
(function(){
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* Preloader: remove fast, never block */
  var pre = document.getElementById("preloader");
  function killPre(){ if(pre && pre.parentNode) pre.parentNode.removeChild(pre); }
  if (pre) { setTimeout(function(){ pre.classList.add("done"); setTimeout(killPre, 450); }, reduce ? 60 : 850); setTimeout(killPre, 1600); }

  /* Gold dust particles in hero */
  var canvas = document.getElementById("goldDust");
  if (canvas && !reduce && canvas.getContext) {
    var ctx = canvas.getContext("2d"), parts = [], raf = null, running = false;
    function sizeCanvas(){
      var r = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width)); canvas.height = Math.max(1, Math.floor(r.height));
    }
    function seed(){
      var n = window.innerWidth < 760 ? 34 : 80; parts = [];
      for (var i=0;i<n;i++) parts.push({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:Math.random()*2.1+0.6,s:Math.random()*0.35+0.12,ph:Math.random()*6.28});
    }
    function tick(t){
      if (!running) return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for (var i=0;i<parts.length;i++){ var p=parts[i];
        p.y -= p.s; p.x += Math.sin(t/1400 + p.ph)*0.25;
        if (p.y < -4){ p.y = canvas.height+4; p.x = Math.random()*canvas.width; }
        var a = 0.35 + 0.4*Math.abs(Math.sin(t/900 + p.ph));
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.283);
        ctx.fillStyle = "rgba(232,199,102,"+a.toFixed(3)+")"; ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    function start(){ if(!running){ running=true; raf=requestAnimationFrame(tick);} }
    function stop(){ running=false; if(raf) cancelAnimationFrame(raf); }
    sizeCanvas(); seed();
    window.addEventListener("resize", function(){ sizeCanvas(); seed(); }, {passive:true});
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function(es){ es.forEach(function(en){ en.isIntersecting ? start() : stop(); }); },{threshold:0.05}).observe(canvas);
    } else start();
  }

  /* City showcase: set filter + scroll to listings */
  document.querySelectorAll("[data-city]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var city = btn.dataset.city, sel = document.getElementById("cityFilter");
      if (!Array.from(sel.options).some(function(o){ return o.value.toLowerCase()===city.toLowerCase(); })) {
        var o=document.createElement("option"); o.value=city; o.textContent=city; sel.appendChild(o);
      }
      sel.value = city; render();
      document.getElementById("annonces").scrollIntoView({behavior: reduce ? "auto" : "smooth"});
    });
  });

  /* Listing detail modal */
  var modal = document.getElementById("listingModal");
  var lastFocus = null;
  function openModal(l){
    if (!modal || !l) return;
    lastFocus = document.activeElement;
    var wa = "https://wa.me/" + String(l.whatsapp||"").replace(/\D/g,"") +
      "?text=" + encodeURIComponent((lang==="ar"?"سلام! شفت الإعلان ديالك فسمسار لكلشي: ":"Bonjour ! J'ai vu votre annonce sur Samsar Lekolchi : ") + l.title);
    document.getElementById("modalPhoto").innerHTML = l.photo_url
      ? '<img src="'+esc(l.photo_url)+'" alt="" onerror="this.remove()">' : '<span class="modal-mark">س</span>';
    document.getElementById("modalCat").textContent = (CAT_LABEL[l.category] && CAT_LABEL[l.category][lang]) || l.category || "";
    document.getElementById("modalCity").textContent = l.city || "";
    document.getElementById("modalTitle").textContent = l.title || "";
    document.getElementById("modalPrice").textContent = l.price || "";
    document.getElementById("modalDesc").textContent = l.description || "";
    var waBtn = document.getElementById("modalWa");
    waBtn.href = wa; waBtn.textContent = t("wa_contact");
    modal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    var close = modal.querySelector(".modal-close"); if (close) close.focus();
  }
  function closeModal(){
    if (!modal) return;
    modal.classList.add("hidden");
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  var grid = document.getElementById("listingsGrid");
  if (grid) {
    grid.addEventListener("click", function(e){
      if (e.target.closest("a")) return; /* WhatsApp button keeps its own action */
      var card = e.target.closest("[data-listing-idx]"); if (!card) return;
      openModal(LISTINGS.filter(matches)[Number(card.dataset.listingIdx)]);
    });
    grid.addEventListener("keydown", function(e){
      if (e.key !== "Enter" && e.key !== " ") return;
      var card = e.target.closest("[data-listing-idx]"); if (!card) return;
      e.preventDefault(); openModal(LISTINGS.filter(matches)[Number(card.dataset.listingIdx)]);
    });
  }
  if (modal) modal.querySelectorAll("[data-modal-close]").forEach(function(el){ el.addEventListener("click", closeModal); });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape") closeModal(); });
  window.__samsarOpenModal = openModal; /* test hook */

  /* Back to top + header shrink */
  var topBtn = document.getElementById("backTop"), header = document.getElementById("siteHeader");
  function onScroll6(){
    var y = window.scrollY || 0;
    if (topBtn) topBtn.classList.toggle("show", y > 700);
    if (header) header.classList.toggle("shrunk", y > 140);
  }
  window.addEventListener("scroll", onScroll6, {passive:true}); onScroll6();
  if (topBtn) topBtn.addEventListener("click", function(){ window.scrollTo({top:0, behavior: reduce ? "auto" : "smooth"}); });

  /* Category card tilt (desktop pointer only) */
  if (!reduce && window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.querySelectorAll(".cat-card").forEach(function(card){
      card.addEventListener("pointermove", function(e){
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left)/r.width - 0.5, y = (e.clientY - r.top)/r.height - 0.5;
        card.style.transform = "perspective(700px) rotateX("+(-y*7)+"deg) rotateY("+(x*7)+"deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function(){ card.style.transform = ""; });
    });
  }
})();

applyLang();
loadListings();
