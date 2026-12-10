# Samsar Lekolchi — samsarlkolchi.com

Site public de Samsar Lekolchi (سمسار لكلشي) : immobilier, voitures et
services à Rissani, Merzouga et Erfoud.

**Hébergement : GitHub Pages uniquement** (compte GitHub `artizana-maroc`,
dépôt public `samsarlkolchi`). Pas de Netlify.

**Aucune annonce fictive n'est publiée** : `listings.json` démarre vide.
La page d'accueil affiche un état vide honnête tant qu'il n'y a pas de
vraies annonces.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page publique (FR, bouton de langue FR / عربي avec RTL) |
| `style.css` | Design du site public |
| `app.js` | Charge `listings.json` (fetch), recherche, filtres ville/catégorie, formulaire WhatsApp |
| `listings.json` | **LA source de données des annonces** (un tableau JSON, vide au départ) |
| `admin.html` / `admin.js` / `admin.css` | Panneau d'administration : ajouter / modifier / supprimer les annonces sans code, via l'API GitHub |
| `CNAME` | Nom de domaine personnalisé GitHub Pages : `samsarlkolchi.com` |
| `.nojekyll` | Dit à GitHub Pages de servir les fichiers tels quels |
| `images/` | (créé automatiquement) photos envoyées depuis le panneau d'administration |

> L'ancien fichier `listings.js` a été supprimé : il ne reste qu'**une seule
> source de vérité**, `listings.json`.

---

## 1. Mettre le site en ligne sur GitHub Pages

1. Sur GitHub, avec le compte **artizana-maroc**, crée un nouveau dépôt :
   - Nom : **`samsarlkolchi`**
   - Visibilité : **Public** (obligatoire pour GitHub Pages gratuit)
   - Ne coche rien d'autre (pas de README automatique).
2. Envoie tous les fichiers de ce dossier dans le dépôt (branche `main`,
   à la racine) : `index.html`, `style.css`, `app.js`, `listings.json`,
   `admin.html`, `admin.js`, `admin.css`, `CNAME`, `.nojekyll`, `README.md`.
   (Sur github.com : « uploading an existing file » ; ou décompresse
   `samsar_site.zip` et envoie tout son contenu.)
3. Dans le dépôt : **Settings → Pages** :
   - Source : **Deploy from a branch**
   - Branch : **`main`**, dossier **`/ (root)`** → Save.
4. GitHub Pages construit le site (1 à 2 minutes). L'adresse temporaire
   est `https://artizana-maroc.github.io/samsarlkolchi/` ; le domaine
   personnalisé prend le relais dès que le DNS ci-dessous est prêt
   (le fichier `CNAME` est déjà dans le dépôt).

## 2. Brancher samsarlkolchi.com (Namecheap → GitHub Pages)

Dans Namecheap → domaine `samsarlkolchi.com` → **Advanced DNS** :
supprime les anciens records de parking / redirection, puis ajoute :

| Type  | Host | Value                   |
|-------|------|-------------------------|
| A     | @    | 185.199.108.153         |
| A     | @    | 185.199.109.153         |
| A     | @    | 185.199.110.153         |
| A     | @    | 185.199.111.153         |
| CNAME | www  | artizana-maroc.github.io |

Ensuite, dans GitHub → dépôt → **Settings → Pages** :
- le champ « Custom domain » doit indiquer `samsarlkolchi.com` (il vient
  du fichier `CNAME`),
- attends que la vérification DNS passe, puis coche
  **« Enforce HTTPS »** dès qu'elle devient disponible (certificat gratuit,
  peut prendre un peu de temps).

Propagation DNS : de quelques minutes à quelques heures.

## 3. Créer le jeton GitHub pour l'administration (une seule fois)

Le panneau `/admin.html` modifie les annonces grâce à un **jeton d'accès
personnel fine-grained**, limité à ce seul dépôt :

1. GitHub → photo de profil → **Settings** → **Developer settings**
   (tout en bas du menu de gauche).
2. **Personal access tokens → Fine-grained tokens → Generate new token**.
3. Nom : par exemple « Samsar Admin ». Date d'expiration : choisis-en une
   (90 jours, par exemple) — il faudra refaire un jeton quand il expire.
4. **Resource owner** : `artizana-maroc`.
5. **Repository access** : **Only select repositories** → choisis
   **`samsarlkolchi`** (uniquement celui-là).
6. **Permissions → Repository permissions → Contents : Read and write**
   (c'est la seule permission nécessaire).
7. **Generate token** et copie le jeton tout de suite (il ne sera plus
   jamais réaffiché).

## 4. Gérer les annonces dans le panneau d'administration

1. Ouvre **https://samsarlkolchi.com/admin.html** (lien « Administration »
   en bas du site).
2. Connexion : propriétaire `artizana-maroc`, dépôt `samsarlkolchi`,
   branche `main`, et colle ton jeton. Clique **« Se connecter »** :
   les annonces actuelles se chargent depuis GitHub.
3. **Ajouter** : remplis le formulaire → « Ajouter l'annonce à la liste ».
   **Modifier** : bouton « Modifier » sur une ligne du tableau.
   **Supprimer** : bouton « Supprimer » (confirmation demandée).
   Photo : colle l'URL d'une image, **ou** envoie une photo depuis ton
   appareil — elle part dans le dossier `images/` du dépôt et son adresse
   se remplit toute seule.
4. Quand ta liste est prête, clique **« Enregistrer sur le site »** :
   les annonces sont écrites dans `listings.json` sur GitHub, et
   **le site se met à jour dans 1 à 2 minutes** (GitHub Pages).
5. Si un message parle d'un **conflit de version**, clique
   « Recharger les données », refais ta modification, puis enregistre
   à nouveau. Rien n'est écrasé automatiquement.

### Sécurité du panneau

- La page `admin.html` est publique, mais **inutilisable sans ton jeton** :
  sans lui, impossible de lire ou d'écrire dans le dépôt.
- Le jeton est enregistré **uniquement dans le navigateur de ton appareil**
  (localStorage). Il n'est **jamais** dans un fichier du site ou du dépôt.
  Ne le colle jamais dans un fichier, un message ou un commit.
- Le bouton « Effacer le jeton de cet appareil » le supprime du navigateur.
- Ne te connecte pas depuis un ordinateur partagé.

## 5. Méthode manuelle (sans le panneau)

Ouvre `listings.json` dans GitHub et modifie le tableau directement.
Chaque annonce est un objet :

```json
{
  "category": "immobilier",
  "title": "Appartement 2 chambres au centre",
  "city": "Rissani",
  "price": "2 500 DH / mois",
  "description": "Description courte et honnête.",
  "whatsapp": "2126XXXXXXXX",
  "photo": ""
}
```

- `category` : `"immobilier"`, `"voitures"` ou `"services"`
- `city` : `"Rissani"`, `"Merzouga"` ou `"Erfoud"`
- `price` : texte libre, ex. « 450 000 DH » ou « Sur devis »
- `whatsapp` : **vrai** numéro du vendeur, format international sans `+`
- `photo` : URL d'une photo (`https://…`), chemin `images/…`, ou `""`

> Règle absolue : jamais de numéro fictif, jamais de prix inventé.
> Les annonces d'exemple du prototype utilisaient des numéros fictifs —
> elles ne doivent JAMAIS être publiées ici.

## Formulaire public « Déposer une annonce »

Sur la page d'accueil, le formulaire n'enregistre rien sur le site :
à l'envoi, il ouvre WhatsApp avec un message pré-écrit envoyé au numéro
plateforme **+212 708 960 628**. Emma valide l'annonce reçue, puis
l'ajoute via le panneau d'administration (section 4).

## Ce qu'Emma doit encore fournir

- Les **10 premières annonces réelles** (objectif : 5 immobilier,
  3 voitures, 2 services) — pour chacune : photos, prix, ville et
  le vrai numéro WhatsApp du vendeur/artisan.
