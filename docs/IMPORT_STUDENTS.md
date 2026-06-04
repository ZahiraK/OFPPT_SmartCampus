# Import automatique élèves (Excel + photos)

Script : **`importStudents.js`**

## Installation des dépendances

```bash
npm install firebase-admin cloudinary dotenv
```

*(Le projet inclut déjà `xlsx`.)*

## Configuration

### 1. Firebase Admin (obligatoire)

1. [Firebase Console](https://console.firebase.google.com/project/cmc-campus-da654/settings/serviceaccounts/adminsdk) → **Comptes de service**
2. **Générer une nouvelle clé privée** → fichier JSON
3. Renommer / placer : `firebase-service-account.json` à la racine du projet  
   *(ne jamais committer — déjà dans `.gitignore`)*

### 2. Cloudinary

Dans `.env` :

```env
CLOUDINARY_CLOUD_NAME=dd2ir8pps
CLOUDINARY_API_KEY=votre_api_key
CLOUDINARY_API_SECRET=votre_api_secret
CLOUDINARY_UPLOAD_PRESET=cmc campus
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
```

Les clés API se trouvent : Cloudinary Dashboard → **API Keys**.

> Alternative sans secret : preset **Unsigned** `cmc campus` (moins recommandé côté serveur).

### 3. Fichiers à préparer

```
OFPPT_SmartCampus/
  data/eleves.xlsx      ← colonnes id, nom, classe, email
  photos/
    stag-001.jpg
    stag-002.jpg
    …
```

Générer le Excel modèle :

```bash
npm run create-excel-template
```

## Exécution

**Test sans Firebase** (vérifie Excel + photos) :

```bash
npm run importStudents:dry
```

**Import réel** :

```bash
npm run importStudents
```

ou :

```bash
node importStudents.js
```

## Résultat Firestore

Collection **`students`**, document ID = `id` :

```json
{
  "id": "stag-002",
  "nom": "Aya Aoulad Ahmidou",
  "prenom": "Aya",
  "classe": "Digital-groupe1",
  "groupe": "Digital-groupe1",
  "email": "aya.aouladahmidou@icloud.com",
  "photoURL": "https://res.cloudinary.com/dd2ir8pps/.../students/stag-002.jpg",
  "embedding": [],
  "totalAbsences": 0,
  "absencesNonJustifiees": 0
}
```

## Embeddings (futur)

La fonction `generateFaceEmbedding()` dans `importStudents.js` retourne `[]` pour l’instant.  
Plus tard : appeler l’API InsightFace (`POST /api/face/embed`) et remplir `embedding` automatiquement.

## Dépannage

| Problème | Solution |
|----------|----------|
| Service account introuvable | Télécharger JSON Firebase Admin |
| Cloudinary 401 | Vérifier API Key + Secret |
| Photo manquante | Warning affiché, import continue |
| App ne liste pas les élèves | `classe` / `groupe` = `Digital-groupe1` |
