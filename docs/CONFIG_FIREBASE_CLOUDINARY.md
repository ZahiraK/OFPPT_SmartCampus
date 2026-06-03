# Configuration manuelle — Firebase + Cloudinary + API visage

Pour que **ton visage devant la caméra** affiche **ton nom** et te marque **présent automatiquement**, suis ces étapes dans l’ordre.

---

## 1. Firebase (Console)

### 1.1 Créer / ouvrir le projet

1. [Firebase Console](https://console.firebase.google.com/) → projet **cmc-campus-da654**.
2. **Project settings** (engrenage) → **Your apps** → ajouter une app **Web**.
3. Copier la config dans `src/lib/firebase.ts` :

```ts
const firebaseConfig = {
  apiKey: 'AIza...',
  authDomain: 'xxx.firebaseapp.com',
  projectId: 'cmc-campus-da654',
  storageBucket: 'xxx.appspot.com',
  messagingSenderId: '...',
  appId: '1:...',
};
```

> Mode démo forcé uniquement si `VITE_DEMO_MODE=true` dans `.env`.

### 1.2 Authentication

1. **Build** → **Authentication** → **Sign-in method** → activer **Email/Password**.
2. **Users** → **Add user** pour chaque compte test, par exemple :
   - `karim.bennani@cmc.ma` / `demo123` (formateur)
   - `youssef.elamrani@cmc.ma` / `demo123` (stagiaire)

### 1.3 Firestore Database

1. **Build** → **Firestore** → **Create database** → mode **test** (dev) ou **production** avec règles ci-dessous.
2. Créer la collection **`students`** (document ID = id stagiaire, ex. `stag-001`).

**Exemple de document** `students/stag-001` :

| Champ | Type | Exemple |
|-------|------|---------|
| `nom` | string | `El Amrani` |
| `prenom` | string | `Youssef` |
| `groupe` | string | `Digital-groupe1` |
| `email` | string | `youssef.elamrani@cmc.ma` |
| `photoURL` | string | URL Cloudinary (étape 2) |
| `embedding` | array | 512 nombres (rempli via **Inscription visage**) |
| `totalAbsences` | number | `0` |
| `absencesNonJustifiees` | number | `0` |
| `createdAt` | timestamp | now |

Répéter pour `stag-002`, `stag-003`, etc. (mêmes IDs que dans l’app).

**Collection `attendance`** (écrite à la fin de séance) :

| Champ | Type |
|-------|------|
| `sessionId` | string |
| `studentId` | string |
| `status` | `present` \| `absent` \| `retard` |
| `detectedBy` | `camera` \| `manuel` |
| `confidence` | number |
| `timestamp` | timestamp |
| `note` | string (optionnel) |

### 1.4 Règles Firestore (développement)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /students/{id} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    match /attendance/{id} {
      allow read, write: if request.auth != null;
    }
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

*(À durcir en production : rôles formateur / admin uniquement.)*

### 1.5 Storage (optionnel si tu utilises Cloudinary)

Si tu n’utilises **pas** Cloudinary, active **Storage** pour les photos de profil. Sinon, **photoURL** pointe vers Cloudinary uniquement.

---

## 2. Cloudinary (photos des stagiaires)

### 2.1 Compte

1. [cloudinary.com](https://cloudinary.com) → compte gratuit.
2. **Dashboard** → noter :
   - **Cloud name** (ex. `dxxxxx`)
   - Créer un **Upload preset** :
     - **Settings** → **Upload** → **Upload presets** → **Add**
     - **Signing Mode** : **Unsigned** (pour upload depuis le navigateur)
     - **Folder** : `cmc/students` (recommandé)
     - Nom du preset : ex. `cmc_faces`

### 2.2 Variables dans `.env` (racine du projet)

```env
VITE_CLOUDINARY_CLOUD_NAME=votre_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=cmc_faces
VITE_FACE_API_URL=http://localhost:8000
```

Redémarrer `npm run dev` après modification du `.env`.

### 2.3 CORS Cloudinary

Les uploads unsigned depuis `localhost:5173` fonctionnent par défaut. En production, ajoute ton domaine dans les paramètres Cloudinary si besoin.

---

## 3. API InsightFace (Python)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

**Sans GPU / test rapide :**

```bash
set FACE_API_MOCK=1
uvicorn main:app --reload --port 8000
```

**Avec vrai modèle :**

```bash
uvicorn main:app --reload --port 8000
```

Vérifier : [http://localhost:8000/health](http://localhost:8000/health) → `"engine": "insightface"` ou `"mock"`.

---

## 4. Workflow dans l’application

### Étape A — Inscrire chaque visage (une fois)

1. Connexion **Formateur**.
2. Menu **Inscription visage** (`/formateur/enroll`).
3. Sélectionner le stagiaire → **Capturer & enregistrer** (face caméra, bon éclairage).
4. L’app :
   - envoie l’image à l’API → **embedding 512-dim** ;
   - upload la photo sur **Cloudinary** → `photoURL` ;
   - sauvegarde tout dans Firestore `students`.

### Étape B — Séance de présence (temps réel)

1. **Séance de présence** → mode **Présentiel**.
2. La caméra tourne en continu ; **toutes les 500 ms** une frame est analysée.
3. Si ton visage correspond à un embedding en base :
   - overlay avec **ton nom** + % confiance ;
   - tu passes **Présent** automatiquement dans la liste.

Pas de bouton « capture d’écran » : c’est le flux vidéo live.

---

## 5. Checklist rapide

| # | Action |
|---|--------|
| 1 | `firebase.ts` rempli (plus de `REPLACE`) |
| 2 | Auth Email activé + utilisateurs créés |
| 3 | Collection `students` avec tes documents |
| 4 | Cloudinary cloud name + preset unsigned dans `.env` |
| 5 | API Python sur port 8000 |
| 6 | Inscription visage pour **chaque** stagiaire avec **sa** photo |
| 7 | Séance présence → tester devant la caméra |

---

## 6. Dépannage

| Problème | Solution |
|----------|----------|
| Nom ne s’affiche pas | `embedding` vide → refaire **Inscription visage** |
| Toujours « absent » | Seuil confiance ; éclairage ; un seul visage dans le cadre |
| API hors ligne | Lancer `uvicorn` ou `FACE_API_MOCK=1` |
| Upload photo échoue | Vérifier preset **unsigned** et variables `.env` |
| Liste vide | `groupe` = `Digital-groupe1` ou lancer `npm run import-students` |

### Import automatique des 19 stagiaires

```bash
npm run import-students
# ou avec identifiants :
node import-students.js karim.bennani@cmc.ma demo123
```

---

## 7. Structure minimale Firestore (résumé)

```
students/
  stag-001  { prenom, nom, groupe, email, photoURL, embedding[512], ... }
  stag-002  { ... }

attendance/
  sess-xxx_stag-001  { sessionId, studentId, status, detectedBy: "camera", confidence, timestamp }
```

Phrase soutenance : *We use InsightFace embeddings stored in Firebase and cosine similarity matching, enabling scalable real-time attendance without retraining.*
