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
| **Démo** | localStorage + `demoData.ts` |

---

## Vue d’ensemble (3 tiers)

```mermaid
flowchart TB
    subgraph Client["Client — Navigateur"]
        UI[React SPA]
        Router[React Router]
        Store[Zustand Auth]
    end
    subgraph Firebase["Firebase Cloud"]
        Auth[Authentication]
        FS[(Firestore)]
        ST[Storage]
    end
    subgraph Optional["Optionnel"]
        API[API Reconnaissance faciale]
    end
    UI --> Router
    UI --> Store
    Store --> Auth
    UI --> FS
    UI --> ST
    UI -.-> API
```

Application **SPA** : rendu côté client, données via SDK Firebase.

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

### 3. Formateur — Présence

```
Séance présence → choix groupe (combobox) → scan facial OU checklist en ligne
```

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

## Sécurité

- **ProtectedRoute** : vérifie `user.role` avant chaque portail.
- **Firestore Security Rules** : lecture/écriture selon `request.auth` (à finaliser hors démo).
- **Guards** : redirection si mauvais rôle.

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

- Connexion API **DeepFace** (reconnaissance faciale réelle)
- Règles Firestore complètes en production
- Notifications push (Firebase Cloud Messaging)

---

[Voir modélisation BDD →](./modele-base-de-donnees.md) · [Diagramme de classes →](./diagramme-classes.md)
