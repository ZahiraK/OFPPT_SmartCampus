# CMC SmartCampus — Modélisation base de données

**Projet hackathon OFPPT** · Firebase Firestore (NoSQL) + Storage

---

## Choix technique

| Élément | Technologie |
|---------|-------------|
| Données | **Cloud Firestore** (collections / documents JSON) |
| Fichiers | **Firebase Storage** (URL dans `cours`) |
| Auth | **Firebase Auth** (5 rôles) |

**Avantages hackathon :** déploiement rapide, temps réel, mode démo (localStorage), règles de sécurité par rôle.

**Rôles :** `stagiaire` · `formateur` · `admin` · `chefpole` · `gestionnaire`

---

## Schéma conceptuel (MCD)

```mermaid
erDiagram
    POLE ||--o{ FILIERE : contient
    FILIERE ||--o{ GROUPE : contient
    GROUPE ||--o{ USER : stagiaires
    POLE ||--o{ MODULE : propose
    MODULE ||--o{ SESSION : planifie
    GROUPE ||--o{ SESSION : suit
    USER_FORMATEUR ||--o{ SESSION : anime
    SESSION ||--o{ PRESENCE : genere
    USER_STAGIAIRE ||--o{ PRESENCE : a
    GROUPE ||--o{ COURS : publie
    MODULE ||--o{ COURS : classe
    USER_STAGIAIRE ||--o{ MODULE_GRADE : notes
    USER_STAGIAIRE ||--o{ DEMANDE : depose
    USER_STAGIAIRE ||--o{ LOST_ITEM : signale
    TERRAIN ||--o{ RESERVATION : reserve
    POLE ||--o{ EVENEMENT : organise
```

### Hiérarchie organisationnelle

```
Pôle (1) ──< (N) Filière (1) ──< (N) Groupe (1) ──< (N) Stagiaire (User)
```

---

## Collections Firestore

| Collection | Clé | Description |
|------------|-----|-------------|
| `users` | `uid` | Comptes (rôle, email, poleId, groupeId, CEF…) |
| `poles` | `id` | Pôles (Digital, Pêche, Gestion…) |
| `filieres` | `id` | Filières → `poleId` |
| `groupes` | `id` | Groupes / classes → `filiereId` |
| `modules` | `id` | Modules (React, BDD, English…) |
| `sessions` | `id` | Séances EDT (présentiel / online / langues) |
| `presences` | `id` | Feuille de présence (stagiaire + session) |
| `moduleGrades` | `id` | Notes OFPPT (CC1–3, EFM, moyennes) |
| `cours` | `id` | Ressources : **cours** · **tp** · **announcement** |
| `demandes` | `id` | Demandes admin + réclamations notes |
| `lostItems` | `id` | Objets perdus / trouvés |
| `terrains` | `id` | Terrains sportifs |
| `reservations` | `id` | Réservations créneaux |
| `evenements` | `id` | Événements campus |
| `activity` | `id` | Fil d’activité (dashboard) |

---

## Collection `cours`

| Attribut | Type | Description |
|----------|------|-------------|
| `id` | string | PK document |
| `classId` | string | Classe formateur (ex. `cls-dev101`) |
| `groupeCode` | string | Code groupe (ex. `DEV101`) |
| `moduleId` | string? | Module (React, English…) |
| `moduleName` | string? | Libellé court |
| `type` | enum | `cours` \| `tp` \| `announcement` |
| `name` | string | Titre / nom fichier |
| `content` | string? | Texte (annonces) |
| `url` | string? | Lien Storage |
| `uploadDate` | timestamp | Date publication |
| `formateurName` | string | Auteur |

---

## Collection `moduleGrades` (notes OFPPT)

| Attribut | Type | Description |
|----------|------|-------------|
| `cef` / `stagiaireId` | string | Stagiaire |
| `moduleCode` | string | Ex. M205 |
| `moduleName` | string | Libellé module |
| `cc1`, `cc2`, `cc3`, `efm` | number? | Contrôles + EFM |
| `moyenneControles` | number? | Moyenne CC (calculée) |
| `moyenneModule` | number? | Moyenne finale |
| `published` | boolean | Visible stagiaire |
| `anneeFormation` | 1 \| 2 | 1ère ou 2ème année |
| `academicYear` | string | Ex. 2025-2026 |
| `groupeId`, `poleId` | string | Filtrage |
| `formateurId` | string | Formateur ayant publié |

---

## Collection `sessions`

| Attribut | Type | Description |
|----------|------|-------------|
| `moduleId` | string | Module |
| `formateurId` | string | Formateur |
| `groupeId` | string | Groupe |
| `groupeName` | string? | Ex. DEV101 |
| `salle` | string | Salle |
| `dateTime` | timestamp | Date/heure |
| `duration` | number | Durée (h) |
| `type` | enum | `présentiel` \| `online` \| `langues` |
| `poleId` | string | Pôle |

---

## Collection `presences`

| Attribut | Type | Description |
|----------|------|-------------|
| `stagiaireId` | string | FK stagiaire |
| `sessionId` | string | FK séance |
| `status` | enum | `présent` \| `absent` |
| `method` | enum | `facial` \| `code` \| `manual` |
| `timestamp` | timestamp | Horodatage |

---

## Règles métier

1. Un **stagiaire** appartient à un groupe → filière → pôle.
2. **Présence** : scan facial / manuel (présentiel) ou checklist (en ligne).
3. **Cours** stagiaire : vue par **module**, onglets Cours / TP / Annonce.
4. **Notes** : import Excel formateur → publication → réclamation possible.
5. Unicité recommandée : `(stagiaireId, sessionId)` pour les présences.

## Index Firestore recommandés

- `presences` : `(sessionId, stagiaireId)`
- `cours` : `(classId, moduleId, uploadDate desc)`
- `sessions` : `(groupeId, dateTime)`
- `demandes` : `(stagiaireId, status)`
- `moduleGrades` : `(stagiaireId, academicYear, published)`

---

[Voir architecture du projet →](./architecture-projet.md) · [Diagramme de classes →](./diagramme-classes.md)
