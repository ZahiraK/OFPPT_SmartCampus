# CMC SmartCampus — Architecture du projet

**Présentation jury Hackathon OFPPT**

---

## Stack technique

| Couche | Technologies |
|--------|----------------|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 3 |
| **Routing** | React Router 7 |
| **État** | Zustand (auth), hooks métier |
| **Formulaires** | React Hook Form + Zod |
| **UI** | Lucide React, Recharts, Sonner |
| **Backend (BaaS)** | Firebase Auth, Firestore, Storage |
| **Reconnaissance faciale** | API **Python** (FastAPI ou Flask) + bibliothèque **InsightFace** |
| **Démo** | localStorage + `demoData.ts` ; scan facial simulé dans `faceRecognition.ts` |

---

## Vue d’ensemble (architecture distribuée)

```mermaid
flowchart TB
    subgraph Client["Client — Navigateur"]
        UI[React SPA]
        Router[React Router]
        Store[Zustand Auth]
        Cam[Webcam / capture image]
    end
    subgraph Firebase["Firebase Cloud"]
        Auth[Authentication]
        FS[(Firestore)]
        ST[Storage]
    end
    subgraph Python["Serveur Python — InsightFace"]
        API[API REST /recognize]
        IF[InsightFace<br/>détection + embedding]
        GAL[Galerie visages<br/>stagiaires enregistrés]
    end
    UI --> Router
    UI --> Store
    Store --> Auth
    UI --> FS
    UI --> ST
    Cam --> UI
    UI -->|POST image base64| API
    API --> IF
    IF --> GAL
    API -->|stagiaireId + score| UI
    UI -->|écriture présence| FS
```

- **Frontend** : application **SPA** (React), rendu et navigation côté client.
- **Firebase** : authentification, données métier (sessions, présences, cours, notes…), fichiers.
- **Python + InsightFace** : service séparé pour la **reconnaissance faciale** à l’entrée des salles (présence formateur). Le navigateur n’exécute pas le modèle ; il envoie une image à l’API et reçoit l’identifiant du stagiaire reconnu.

> En mode démo (`apiKey: REPLACE`), l’appel InsightFace est **mocké** dans `src/lib/faceRecognition.ts` ; en production, le même hook appelle l’API Python.

---

## Architecture en couches

```mermaid
flowchart LR
    subgraph Presentation["Présentation"]
        P1[pages/]
        P2[components/]
    end
    subgraph Application["Application"]
        H[hooks/]
        R[router/]
    end
    subgraph Domaine["Domaine"]
        L[lib/]
        T[types/]
    end
    subgraph Data["Données"]
        FB[firebase.ts]
        DD[demoData]
    end
    P1 --> H
    P2 --> H
    H --> L
    L --> FB
    L --> DD
    R --> P1
```

| Couche | Dossier | Rôle |
|--------|---------|------|
| **Présentation** | `src/pages/`, `src/components/` | Écrans et UI |
| **Application** | `src/hooks/`, `src/router/` | Logique React, navigation |
| **Domaine** | `src/lib/`, `src/types/` | Règles métier, modèles |
| **Données** | `firebase.ts`, Firestore | Persistance |

---

## Structure du projet

```
OFPPT_SmartCampus/
├── api-face/               # (équipe) Service Python InsightFace — hors dépôt ou repo séparé
│   ├── app.py              # FastAPI / Flask — endpoint POST /recognize
│   ├── insightface_model/  # Modèle buffalo_l ou équivalent
│   └── embeddings/         # Vecteurs faciaux par stagiaire (CEF / uid)
├── public/                 # Assets statiques (favicon)
├── src/
│   ├── assets/             # Logo CMC
│   ├── components/
│   │   ├── layout/         # AppShell, Sidebar, Topbar
│   │   ├── ui/             # Button, Card, Input, Badge…
│   │   ├── shared/         # PageBackButton, ResourceTypeTabs…
│   │   ├── formateur/       # ClassCard, SessionGroupPicker…
│   │   └── stagiaire/      # ModuleCard, notes, événements
│   ├── hooks/              # useAuth, useFirestore, useClassResources…
│   ├── lib/                # firebase, demoData, i18n, grades…
│   ├── pages/
│   │   ├── auth/           # Login
│   │   ├── stagiaire/      # Portail stagiaire
│   │   ├── formateur/      # Portail formateur
│   │   ├── admin/
│   │   ├── chefpole/
│   │   └── gestionnaire/
│   ├── router/             # Routes + guards
│   ├── store/              # authStore
│   └── types/              # Interfaces TypeScript
├── docs/                   # Documentation jury
└── package.json
```

---

## Portails par rôle

| Rôle | Route base | Fonctionnalités principales |
|------|------------|----------------------------|
| **Stagiaire** | `/stagiaire` | EDT, présence, notes, cours (modules), demandes, terrains, objets trouvés, événements |
| **Formateur** | `/formateur` | Dashboard classes, séance présence, notes Excel, réclamations, upload cours/TP/annonce |
| **Admin** | `/admin` | Constructeur EDT, demandes, terrains, absences, événements, stagiaires |
| **Chef de pôle** | `/chefpole` | Vue pôle |
| **Gestionnaire** | `/gestionnaire` | Dashboard opérations |

Chaque portail utilise **AppShell** (sidebar + topbar) avec menu adapté au rôle.

---

## Flux métier principaux

### 1. Authentification

```
Login → choix rôle → Firebase Auth (ou démo) → redirect dashboard selon rôle
```

### 2. Formateur — Classes & cours

```
Dashboard (cartes classes) → classe → Upload par module (Cours / TP / Annonce)
```

### 3. Formateur — Présence (InsightFace)

```
Séance présence → choix groupe (combobox)
    → mode présentiel : webcam → capture → POST API Python (/recognize)
         → InsightFace compare l’embedding à la galerie → stagiaireId + confidence
         → React marque le stagiaire présent → enregistrement Firestore (collection presences)
    → mode en ligne : checklist manuelle (sans API faciale)
```

Fichiers côté React : `PresenceSessionPage.tsx`, `lib/faceRecognition.ts`, `lib/presenceSessions.ts`.

### 4. Stagiaire — Cours

```
Grille modules (couleurs) → module → onglets Cours / TP / Annonce
```

### 5. Notes OFPPT

```
Formateur : import Excel → publication
Stagiaire : consultation par module → réclamation si besoin
```

---

## Service Python — InsightFace

| Élément | Description |
|---------|-------------|
| **Rôle** | Identifier un stagiaire à partir d’une photo prise à la caméra |
| **Stack** | Python 3, **InsightFace** (détection ArcFace / modèles pré-entraînés), API REST |
| **Entrée** | Image (JPEG/PNG ou base64) envoyée par le frontend |
| **Sortie** | `{ stagiaireId, displayName, confidence }` — même contrat que `FaceRecognitionResult` dans `faceRecognition.ts` |
| **Galerie** | Embeddings calculés à l’inscription (photo CEF / photo profil) ; comparaison par distance cosinus |
| **Hébergement** | Machine locale (`localhost:8000`) en dev ; serveur campus ou cloud en démo jury |

**Séparation des responsabilités**

- **InsightFace (Python)** : vision par ordinateur uniquement (pas d’accès direct à Firestore).
- **React** : UX, session de présence, écriture des présences dans Firebase.
- **Firebase** : source de vérité pour les utilisateurs, groupes et historique de présence.

---

## Sécurité

- **ProtectedRoute** : vérifie `user.role` avant chaque portail.
- **Firestore Security Rules** : lecture/écriture selon `request.auth` (à finaliser hors démo).
- **Guards** : redirection si mauvais rôle.
- **API InsightFace** : réservée au réseau campus / clé API ; ne pas exposer publiquement sans authentification.

---

## Déploiement

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # sortie dans dist/
```

Hébergement possible : **Firebase Hosting**, Netlify, Vercel.

---

## Évolutions prévues

- Brancher `recognizeFaceFromCamera()` sur l’API **InsightFace** (remplacer le mock démo)
- Enrôlement facial : script Python pour générer les embeddings depuis les photos stagiaires
- Règles Firestore complètes en production
- Notifications push (Firebase Cloud Messaging)

---

[Voir modélisation BDD →](./modele-base-de-donnees.md) · [Diagramme de classes →](./diagramme-classes.md)
