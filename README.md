# Samsar Lekolchi — samsarlkolchi.com (v3)

Site public de Samsar Lekolchi (سمسار لكلشي) : immobilier, voitures,
services, emploi… **tout, partout au Maroc** (décision d'Emma, 2026-12-11 : « سمسار الكلشي
c'est dans tout le Maroc » — pas seulement Rissani/Merzouga/Erfoud, qui
restent de simples villes d'exemple dans les suggestions). Le champ ville
du formulaire est libre (avec suggestions), et le filtre ville du site
est construit dynamiquement à partir des villes des annonces publiées.

**Hébergement : GitHub Pages uniquement** (compte GitHub `artizana-maroc`,
dépôt public `samsarlkolchi`). Pas de Netlify. Artizana et Samsar sont
deux sites différents et séparés.

**Nouveauté v3 (décision d'Emma, 2026-12-11)** : les vendeurs déposent
eux-mêmes leur annonce **et leur photo** sur le site. L'annonce arrive
« en attente » et **Emma la valide avant publication** dans
`/admin.html`. Le dépôt par WhatsApp a été abandonné (le bouton WhatsApp
de l'offre Pro et les boutons de contact de chaque annonce restent).

## Comment ça marche

- **Backend : Supabase (gratuit)**, projet `samsarlkolchi`.
  - Table `public.listings` : `id`, `created_at`, `category`
    (texte libre ; catégories du site : `immobilier`, `voitures`,
    `services`, `emploi`, `electronique`, `maison`, `mariage`,
    `animaux`, `agriculture`, `mode`, `autre` — décision d'Emma,
    2026-12-11 : « سمسار لكلشي » = tout doit être dedans),
    `city`, `title`, `price`,
    `description`, `whatsapp`, `photo_url`, `status`
    (`pending` / `approved` / `rejected`, défaut `pending`), `featured`.
  - Règles de sécurité (RLS) :
    - visiteurs anonymes : lecture **uniquement** des annonces
      `approved`, envoi **uniquement** en `pending` ;
    - Emma authentifiée (son adresse e-mail d'administratrice) :
      accès complet (valider, refuser, retirer, supprimer, publier).
  - Bucket de stockage public `listing-photos` pour les photos
    (envoi anonyme autorisé, lecture publique).
- **Page d'accueil** : lit les annonces `approved` via l'API REST
  Supabase (tri : mises en avant d'abord, puis les plus récentes).
  Aucune annonce = état vide honnête, aucune annonce fictive.
- **Formulaire « Déposer une annonce »** : photo optionnelle mais
  fortement conseillée (aperçu avant envoi, 5 Mo maximum), envoi de la
  photo dans le bucket, puis création de l'annonce en `pending`.
  Message au vendeur : « Annonce reçue ! Elle apparaîtra sur le site
  après validation. » (FR + arabe/darija, RTL.)
- **Admin `/admin.html`** : connexion par **lien magique e-mail**
  (pas de mot de passe). File « En attente de validation » avec
  **Valider et publier** / **Refuser**, liste « Annonces publiées »
  avec **Retirer du site** / **Supprimer définitivement**, et un
  formulaire pour publier directement ses propres annonces.

## Configuration — à faire une seule fois

1. Créer le projet Supabase `samsarlkolchi` (plan gratuit), la table,
   les règles RLS et le bucket `listing-photos` décrits ci-dessus.
2. Dans Supabase → **Authentication → URL Configuration** :
   - **Site URL** : `https://samsarlkolchi.com`
   - **Redirect URLs** : ajouter `https://samsarlkolchi.com/admin.html`
     (sans ça, le lien magique de connexion ne reviendra pas sur l'admin).
3. Ouvrir **`config.js`** et remplacer les deux valeurs d'exemple :
   - `SUPABASE_URL` → Project Settings → API → **Project URL**
   - `SUPABASE_ANON_KEY` → Project Settings → API → clé **anon public**
     (cette clé est publique par conception ; ne **jamais** mettre la
     clé `service_role`, qui est secrète).
4. Publier les fichiers sur GitHub Pages (voir ci-dessous), puis tester
   en vrai : déposer une annonce test avec photo depuis le site,
   la valider dans l'admin, vérifier qu'elle apparaît, puis la retirer.

Tant que `config.js` contient les valeurs d'exemple, le site affiche
l'état vide et le formulaire répond honnêtement que l'envoi a échoué —
aucun faux succès.

## Le jeton GitHub n'est plus nécessaire

Dans la v2, l'admin modifiait `listings.json` avec un jeton personnel
GitHub (PAT). **En v3, ce jeton ne sert plus** : les annonces vivent
dans Supabase et Emma se connecte par lien e-mail. Ne pas créer de PAT
pour Samsar. (`listings.json` reste dans le dépôt mais n'est plus lu
par le site.)

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page publique (annonces, comment ça marche, Pro, dépôt) |
| `style.css` | Styles du site public |
| `config.js` | URL Supabase + clé anon public (à remplir, voir ci-dessus) |
| `app.js` | Annonces Supabase, filtres, FR/AR, formulaire de dépôt + photo |
| `admin.html` / `admin.js` / `admin.css` | Validation des annonces (lien magique) |
| `listings.json` | Ancien fichier v2, plus utilisé |
| `CNAME` | `samsarlkolchi.com` pour GitHub Pages |
| `.nojekyll` | GitHub Pages sert les fichiers tels quels |

## Publication

Dépôt GitHub `artizana-maroc/samsarlkolchi`, branche `main`, racine.
DNS Namecheap déjà en place (A `@` → 185.199.108–111.153,
CNAME `www` → `artizana-maroc.github.io`). Après un envoi de fichiers,
le site se met à jour dans 1 à 2 minutes.
