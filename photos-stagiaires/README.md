# Photos des stagiaires

Placez ici une photo par stagiaire, **nom du fichier = id Firestore** :

```
stag-001.jpg   → Youssef El Amrani
stag-002.jpg   → Aya Aoulad Ahmidou
stag-003.png   → Zahira Ktaib
…
stag-019.jpg
```

Puis à la racine du projet :

```bash
npm run upload-photos
```

Les URLs Cloudinary seront écrites dans Firestore (`students` → `photoURL`).
