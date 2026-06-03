# Démo jury — fichiers Excel OFPPT réels

Les fichiers reprennent la structure des exports **hackathon** (`DEVOWFS201-M205.xlsx`, `Etat (1).xlsx`), avec les **6 stagiaires** du groupe **Groupe Digital 1** et les notes **M205**.

## Fichiers à utiliser (recommandé)

| Fichier | Usage |
|---------|--------|
| **`DEVOWFS201-M205-groupe-digital-1.xlsx`** | Saisie OFPPT : CEF, Nom, Prénom, CC1–CC3, EFM — **import par CEF** |
| **`Etat-M205-groupe-digital-1.xlsx`** | Export « Etat » : CEF vides, notes par **ordre de ligne** (comme l’autre appli OFPPT) |

Copies non modifiées des originaux : `public/demo/references/`

Alias : `jury-import-notes-M205-groupe-digital-1.xlsx` = même contenu que DEVOWFS.

## Scénario devant le jury

1. **Formateur** : `karim.bennani@cmc.ma` / `demo123`
2. **Notes** → **Groupe Digital 1** → **M205** (2ème année)
3. **Import des notes** → glisser **`DEVOWFS201-M205-groupe-digital-1.xlsx`** (ou bouton *Démo saisie DEVOWFS*)
4. Variante avancée : importer **`Etat-M205-groupe-digital-1.xlsx`** → message *reliées par ordre*
5. **Stagiaire** : `youssef.elamrani@cmc.ma` / `demo123` → notes publiées
6. **Réclamation** CC2 sur Youssef (formateur → Réclamations)

## Régénérer les fichiers (après changement des notes démo)

```bash
python scripts/generate-jury-demo-excel.py
```

## Données (feuille DEVOWFS / lignes Etat)

| CEF | Nom | Prénom | CC1 | CC2 | CC3 | EFM |
|-----|-----|--------|-----|-----|-----|-----|
| 2011041500234 | BENJELLOUN | AMINA | 15 | 14 | 16 | 34 |
| 2009032200456 | FASSI | MEHDI | 13 | 12 | 14 | 30 |
| 2008061100789 | KETTANI | SALMA | 17 | 16 | 18 | 36 |
| 2005122400210 | EL AMRANI | YOUSSEF | 14 | 11 | 13 | 32 |
| 2007021800345 | TAZI | IMANE | 12 | Absent | 13 | 28 |
| 2006110900567 | OUAZZANI | RACHID | 16 | 15 | 17 | 35 |
