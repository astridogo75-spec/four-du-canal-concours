# Concours amateur du Four du Canal

Page d'inscription à un concours de tartes amateur. **Projet d'étude : la pâtisserie, le concours, le jury et les coordonnées sont fictifs.**

Démonstration : https://four-du-canal-concours.netlify.app

## Ce que fait la page

- Elle présente le concours, puis propose un formulaire court. Le nombre de places restantes est à jour.
- L'inscription est enregistrée dans une base Postgres et confirmée à l'écran par un numéro.
- La 21e inscription et une adresse déjà inscrite sont refusées avec une explication, même si plusieurs personnes envoient en même temps.
- Tout fonctionne sans JavaScript. Le script ajoute les places restantes et garde les réponses si la connexion coupe.
- Les inscriptions sont effacées automatiquement le 10 février 2027.

## Choix

| Choix | Raison |
|---|---|
| HTML et CSS, sans framework | Page légère, qui marche sur de vieux appareils |
| Polices du système, photos en AVIF et WebP | Moins de données à télécharger |
| Vérification côté serveur | Mêmes messages avec ou sans JavaScript |
| Netlify et sa base Postgres | Page, code et données au même endroit |

## Organisation

- `src/concours.mjs` : date, lieu, nombre de places. À modifier en premier.
- `src/pages.mjs`, `src/formulaire.mjs` : textes et pages.
- `src/design-system.css` : design system du projet ; `src/page.css` : mise en page propre à ce site.
- `src/validation.mjs`, `src/inscriptions.mjs` : règles et accès à la base.
- `netlify/functions/` : adresses appelées par le site. `netlify/database/migrations/` : création de la table.

## Lancer le projet

Il faut Node 22 et une base Postgres locale.

```bash
npm install
psql "$NETLIFY_DB_URL" -f netlify/database/migrations/20261222160000_creer_inscriptions.sql
npm run dev      # http://localhost:8888, utilise NETLIFY_DB_URL
TEST_DB_URL=postgres://… npm test   # base de test dédiée : elle est vidée
```

## Limites connues

- Pour annuler une inscription, il faut supprimer la ligne dans la base : l'outil du jury n'est pas encore construit.
- L'adresse de contact est un exemple et ne reçoit aucun message.
- Pas d'audit d'accessibilité complet ni de test avec un lecteur d'écran.
