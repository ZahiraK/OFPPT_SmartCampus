"""
Génère public/demo/modele-edt-complet-cmc.xlsx (même contenu que le bouton dans l'app).
Nécessite : pip install openpyxl xlsxwriter (ou exécuter depuis l'app / build).
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "demo" / "modele-edt-complet-cmc.xlsx"


def main() -> None:
    script = ROOT / "scripts" / "build-edt-template.mjs"
    if script.exists():
        subprocess.check_call(["node", str(script)], cwd=str(ROOT))
        print("Wrote", OUT)
        return
    print("Run npm run dev and use Chef de pôle → Modèle Excel complet, or add build-edt-template.mjs")
    sys.exit(1)


if __name__ == "__main__":
    main()
