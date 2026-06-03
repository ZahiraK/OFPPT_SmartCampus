# CMC SmartCampus

Plateforme de gestion campus pour les Cités des Métiers et des Compétences (CMC).

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v3 (thème CMC)
- Firebase (Auth, Firestore, Storage)
- react-router-dom, zustand, react-hook-form + zod, recharts, sonner

## Démarrage

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:5173](http://localhost:5173)

## Connexion démo

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Stagiaire | youssef.elamrani@cmc.ma | demo123 |
| Formateur | karim.bennani@cmc.ma | demo123 |
| Admin | admin@cmc.ma | demo123 |
| Chef de Pôle | chef.digital@cmc.ma | demo123 |
| Gestionnaire | gestionnaire@cmc.ma | demo123 |

En mode démo (`apiKey: REPLACE` dans `src/lib/firebase.ts`), les données sont servies localement. Remplacez la config Firebase pour activer Auth/Firestore réels.

## Seed Firestore

En développement, cliquez sur **Seed DB** (coin bas-gauche) pour initialiser Firestore une fois la config Firebase est renseignée.

## Structure

Voir `src/` — pages par rôle (`stagiaire`, `formateur`, `admin`, `chefpole`, `gestionnaire`), composants UI, hooks Firestore, i18n centralisé dans `src/lib/i18n.ts`.
