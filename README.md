# Concours amateur du Four du Canal

Page d'inscription à un concours de tartes amateur, et outil de notation pour l'équipe et le jury. **Projet d'étude : la pâtisserie, le concours, le jury et les coordonnées sont fictifs.**

- Page du concours : https://four-du-canal-concours.netlify.app
- Espace équipe : https://four-du-canal-concours.netlify.app/equipe (codes remis à part, jamais dans ce dépôt)

## Ce que fait la page

- Elle présente le concours, puis propose un formulaire court. Le nombre de places restantes est à jour.
- L'inscription est enregistrée dans une base Postgres et confirmée à l'écran par un numéro.
- La 21e inscription et une adresse déjà inscrite sont refusées avec une explication, même si plusieurs personnes envoient en même temps.
- Tout fonctionne sans JavaScript. Le script ajoute les places restantes et garde les réponses si la connexion coupe.
- Les inscriptions sont effacées automatiquement le 10 février 2027.

## Ce que fait l'espace équipe

Quatre codes personnels : un pour l'organisation, un par juré.

- **Organisation** : liste et recherche, correction ou annulation d'une inscription, réception des tartes, absence d'un juré, clôture, classement, fiches à imprimer.
- **Jury** : chaque juré note les tartes par demi-point et écrit un avis. Il ne voit ni le nom du participant, ni les notes des autres, ni le classement. Ces informations ne sont pas envoyées à son navigateur.
- **Calcul** : total de chaque juré sur 20, puis moyenne des jurés présents. Un juré qui part avant d'avoir tout noté ne compte pas ; un juré qui a tout noté ne peut plus être déclaré absent. Le détail par juré s'ouvre sous chaque tarte du classement. À égalité, la meilleure moyenne en goût passe devant ; sinon, les participants sont ex æquo. La comparaison se fait sur les valeurs exactes, avant l'arrondi à deux décimales.
- **Clôture** : refusée tant qu'il manque une note. Ensuite, plus aucune note ne change, sauf réouverture.
- **Démonstration** : « Remettre les exemples à zéro » remplace tout par huit participants inventés.

## Choix

| Choix | Raison |
|---|---|
| HTML et CSS, sans framework | Page légère, qui marche sur de vieux appareils |
| Polices du système, photos en AVIF et WebP | Moins de données à télécharger |
| Vérification côté serveur | Mêmes messages avec ou sans JavaScript |
| Netlify et sa base Postgres | Page, code et données au même endroit |

## Organisation du code

- `src/concours.mjs` : date, lieu, nombre de places. À modifier en premier.
- `src/pages.mjs`, `src/formulaire.mjs` : textes et pages.
- `src/design-system.css` : design system du projet ; `src/page.css` : mise en page propre à ce site.
- `src/validation.mjs`, `src/inscriptions.mjs` : règles et accès à la base.
- `src/equipe.mjs` : adresses et droits de l'espace équipe ; `src/equipe-pages.mjs` : ses pages ; `src/equipe-base.mjs` : ses données.
- `src/classement.mjs` : calcul du classement ; `src/acces.mjs` : codes et accès ; `src/exemples.mjs` : participants inventés.
- `netlify/functions/` : adresses appelées par le site. `netlify/database/migrations/` : création des tables.

## Lancer le projet

Il faut Node 22 et une base Postgres locale.

```bash
npm install
for f in netlify/database/migrations/*.sql; do psql "$NETLIFY_DB_URL" -f "$f"; done
npm run dev      # http://localhost:8888, utilise NETLIFY_DB_URL
TEST_DB_URL=postgres://… npm test   # base de test dédiée : elle est vidée
```

L'espace équipe demande cinq variables d'environnement : `CODE_ORGANISATION`, `CODE_VASSEUR`, `CODE_BENALI`, `CODE_ORSINI` (8 caractères au moins, tous différents) et `SECRET_SESSION` (32 caractères au moins, au hasard). Changer un code ferme les accès ouverts avec l'ancien.

## Limites connues

- Un code perdu se change dans les réglages Netlify, pas dans l'outil.
- Cinq codes faux bloquent la connexion internet utilisée pendant 15 minutes : sur le Wi-Fi de la boutique, tout le monde attend.
- Les listes ne se rafraîchissent pas seules : il faut recharger la page.
- L'adresse de contact est un exemple et ne reçoit aucun message.
- Pas d'audit d'accessibilité complet ni de test avec un lecteur d'écran.
