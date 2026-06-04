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

## Import élèves (Excel + photos → Cloudinary + Firestore)

```bash
npm run create-excel-template   # génère data/eleves.xlsx
# Placer les photos dans photos/stag-001.jpg, …
# Télécharger firebase-service-account.json (voir docs/IMPORT_STUDENTS.md)
npm run importStudents:dry      # test
npm run importStudents          # import réel
```

Guide complet : [docs/IMPORT_STUDENTS.md](docs/IMPORT_STUDENTS.md)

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

## Notes (OFPPT — M1xx / M2xx)

- **Formateur** : import du **fichier de notes** OFPPT (export Excel de l’autre application), lignes reliées au groupe par ordre, brouillon/publication en un clic.
- **Stagiaire** : ne voit que ses notes **publiées** (filtrage par `stagiaireId` + `published`). Onglets **1ère / 2ème année**, moyenne annuelle et **relevé de notes** Excel par année de formation.
- Formules : moyenne CC = moyenne(CC1, CC2, CC3) avec « Absent » = 0 ; moyenne module = (moy. CC + EFM/2) / 2.

## Cours / TP / Corrections

- Fichiers scopés par **pôle** et **groupe**.
- Corrections **communes** (groupe) ou **personnelles** (code source — un seul stagiaire).

## Seed Firestore

En développement, cliquez sur **Seed DB** (coin bas-gauche) pour initialiser Firestore une fois la config Firebase est renseignée. Déployez `firestore.rules` pour les règles de confidentialité en production.

## Structure

Voir `src/` — pages par rôle (`stagiaire`, `formateur`, `admin`, `chefpole`, `gestionnaire`), composants UI, hooks Firestore, i18n centralisé dans `src/lib/i18n.ts`.
