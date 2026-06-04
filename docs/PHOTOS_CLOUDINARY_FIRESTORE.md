# Photos Cloudinary → Firestore

Trois façons d’ajouter `photoURL` dans la collection **`students`**.

---

## Méthode 1 — Automatique dans l’app (recommandée pour le visage)

**Formateur** → **Inscription visage** → choisir le stagiaire → **Capturer mon visage**

L’app fait tout seule :

1. Upload photo → **Cloudinary** (`secure_url`)
2. Extraction **embedding** → API InsightFace
3. Mise à jour Firestore :

```json
{
  "photoURL": "https://res.cloudinary.com/dd2ir8pps/...",
  "embedding": [ /* 512 nombres */ ]
}
```

> Pour le **scan** (nom + présent), il faut surtout **`embedding`**.  
> **`photoURL`** sert à afficher l’avatar dans la liste.

Redémarrer `npm run dev` après modification du `.env`.

---

## Méthode 2 — Dossier local + script (photos déjà sur PC)

1. Créer `photos-stagiaires/` à la racine du projet
2. Copier les images :
   - `stag-001.jpg`
   - `stag-002.jpg`
   - … jusqu’à `stag-019.jpg`
3. Exécuter :

```bash
npm run upload-photos
```

Le script :

- envoie chaque fichier à Cloudinary (preset **cmc campus**, unsigned)
- met à jour `students/{id}.photoURL` dans Firestore

---

## Méthode 3 — Manuellement dans Cloudinary + Firestore

### A. Upload dans Cloudinary

1. [Cloudinary Media Library](https://console.cloudinary.com/)
2. **Upload** → choisir la photo
3. Clic sur l’image → **Copy URL** (format `https://res.cloudinary.com/dd2ir8pps/...`)

Ou utiliser le dossier `cmc/students` pour rester organisé.

### B. Coller l’URL dans Firestore

1. [Firebase Console](https://console.firebase.google.com/project/cmc-campus-da654/firestore)
2. Collection **`students`** → document **`stag-002`** (ex. Aya)
3. Champ **`photoURL`** → coller l’URL Cloudinary
4. **Enregistrer**

Répéter pour chaque stagiaire.

---

## Vérification

Dans Firestore, un document type :

| Champ | Exemple |
|-------|---------|
| `photoURL` | `https://res.cloudinary.com/dd2ir8pps/image/upload/...` |
| `embedding` | tableau de 512 nombres (vide `[]` si photo seule sans inscription visage) |
| `groupe` | `Digital-groupe1` |

Dans l’app : **Séance de présence** → la liste doit montrer les avatars.

---

## Erreurs fréquentes

| Erreur | Solution |
|--------|----------|
| Upload refusé | Preset **cmc campus** en mode **Unsigned** |
| `photoURL` vide | Relancer capture ou `npm run upload-photos` |
| Scan sans nom | `embedding` vide → **Inscription visage** (pas seulement la photo) |
| Document introuvable | Id fichier = id Firestore (`stag-002`, pas `aya.jpg`) |

---

## Récap

| Besoin | Méthode |
|--------|---------|
| Photo + reconnaissance faciale | **Inscription visage** (méthode 1) |
| Photo seulement (fichiers PC) | **npm run upload-photos** (méthode 2) |
| 1–2 photos à la main | Console Cloudinary + Firestore (méthode 3) |
