"""
Génère les fichiers Excel de test import (format Etat OFPPT).
Usage : python scripts/generate-jury-demo-excel.py
"""
from __future__ import annotations

import shutil
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
HACKATHON = Path(r"c:\Users\DevMachine\Downloads\hackathon")
OUT = ROOT / "public" / "demo"
REFS = OUT / "references"

# (CEF, NOM, PRENOM, CIN, CC1, CC2, CC3, EFM, CC2_absent)
STAGIAIRES = [
    ("2011041500234", "BENJELLOUN", "AMINA", "BE123456", 15, 14, 16, 34, False),
    ("2009032200456", "FASSI", "MEHDI", "BE234567", 13, 12, 14, 30, False),
    ("2008061100789", "KETTANI", "SALMA", "BE345678", 17, 16, 18, 36, False),
    ("2005122400210", "EL AMRANI", "YOUSSEF", "BE456789", 14, 11, 13, 32, False),
    ("2007021800345", "TAZI", "IMANE", "BE567890", 12, None, 13, 28, True),
    ("2006110900567", "OUAZZANI", "RACHID", "BE678901", 16, 15, 17, 35, False),
]

ETAT_HEADERS = [
    "Cef",
    "Nom & Prénom",
    "Cin",
    "Note CC1/20",
    "Note CC2/20",
    "Note CC3/20",
    "Note EFM /40",
    "Moyenne Contrôles",
    "Moyenne Module",
]


def cc_num(v: float | None, absent: bool) -> float:
    if absent:
        return 0.0
    return float(v or 0)


def moy_ctrl(cc1, cc2, cc3, a2=False):
    return round((cc_num(cc1, False) + cc_num(cc2, a2) + cc_num(cc3, False)) / 3, 2)


def moy_mod(m_ctrl, efm):
    return round((m_ctrl + (efm / 2)) / 2, 2)


def sorted_stagiaires():
    return sorted(STAGIAIRES, key=lambda r: (f"{r[1]} {r[2]}".lower(), r[0]))


def write_etat_workbook(path: Path, *, fill_identity: bool) -> None:
    tpl = HACKATHON / "Etat (1).xlsx"
    if tpl.exists():
        shutil.copy2(tpl, path)
        wb = openpyxl.load_workbook(path)
        ws = wb.active
        if ws.max_row > 1:
            ws.delete_rows(2, ws.max_row - 1)
    else:
        wb = openpyxl.Workbook()
        ws = wb.active
        for c, h in enumerate(ETAT_HEADERS, 1):
            ws.cell(1, c, h)

    # En-têtes exacts (ligne 1)
    for c, h in enumerate(ETAT_HEADERS, 1):
        ws.cell(1, c, h)

    for i, row in enumerate(sorted_stagiaires(), 2):
        cef, nom, prenom, cin, c1, c2, c3, efm, cc2_abs = row
        nom_complet = f"{nom} {prenom}"
        mc = moy_ctrl(c1, c2, c3, cc2_abs)
        mm = moy_mod(mc, efm)

        if fill_identity:
            ws.cell(i, 1, cef)
            ws.cell(i, 2, nom_complet)
            ws.cell(i, 3, cin)
        else:
            ws.cell(i, 1, None)
            ws.cell(i, 2, None)
            ws.cell(i, 3, None)

        ws.cell(i, 4, c1)
        ws.cell(i, 5, "Absent" if cc2_abs else c2)
        ws.cell(i, 6, c3)
        ws.cell(i, 7, efm)
        ws.cell(i, 8, mc)
        ws.cell(i, 9, mm)

    wb.save(path)
    print("Wrote", path)


def write_devowfs(path: Path) -> None:
    tpl = HACKATHON / "DEVOWFS201-M205.xlsx"
    if tpl.exists():
        shutil.copy2(tpl, path)
        wb = openpyxl.load_workbook(path)
        ws = wb.active
        ws.title = "DEVOWFS201-M205"
        if ws.max_row > 1:
            ws.delete_rows(2, ws.max_row - 1)
    else:
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "DEVOWFS201-M205"
        headers = ["CEF", "Nom ", "Prénom", "CC1", "CC2", "CC3", "EFM"]
        for c, h in enumerate(headers, 1):
            ws.cell(1, c, h)

    for i, row in enumerate(sorted_stagiaires(), 2):
        cef, nom, prenom, _cin, c1, c2, c3, efm, cc2_abs = row
        ws.cell(i, 1, cef)
        ws.cell(i, 2, nom)
        ws.cell(i, 3, prenom)
        ws.cell(i, 4, c1)
        ws.cell(i, 5, "Absent" if cc2_abs else c2)
        ws.cell(i, 6, c3)
        ws.cell(i, 7, efm)

    wb.save(path)
    print("Wrote", path)


def copy_references() -> None:
    REFS.mkdir(parents=True, exist_ok=True)
    for name in ["DEVOWFS201-M205.xlsx", "Etat (1).xlsx"]:
        src = HACKATHON / name
        if src.exists():
            shutil.copy2(src, REFS / name)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    copy_references()

    # Fichier principal pour tester l’import (format Etat complet)
    test_file = OUT / "import-test-Etat-M205-groupe-digital-1.xlsx"
    write_etat_workbook(test_file, fill_identity=True)

    write_etat_workbook(OUT / "Etat-M205-groupe-digital-1.xlsx", fill_identity=True)
    write_etat_workbook(
        OUT / "Etat-M205-groupe-digital-1-sans-identite.xlsx", fill_identity=False
    )
    write_devowfs(OUT / "DEVOWFS201-M205-groupe-digital-1.xlsx")

    print()
    print("=== Fichier a utiliser pour le test ===")
    print(test_file)
    print()
    print("Formateur: karim.bennani@cmc.ma / demo123")
    print("Notes -> Groupe Digital 1 -> M205 -> Import des notes")


if __name__ == "__main__":
    main()
