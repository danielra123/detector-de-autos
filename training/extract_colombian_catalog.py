"""Extract Colombian make/line/displacement/year references from MinTransporte PDF."""

from __future__ import annotations

import json
import re
from pathlib import Path

import fitz


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "colombia_vehicle_base_2027.pdf"
DESTINATION = ROOT.parent / "src" / "data" / "colombiaVehicles.json"
MODEL_YEARS = list(range(2002, 2027))
NUMBER = re.compile(r"^\d+(?:[.,]\d+)?$")


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"No existe la fuente oficial descargada: {SOURCE}")

    document = fitz.open(SOURCE)
    lines = [
        line.strip()
        for page in document
        for line in page.get_text().splitlines()
        if line.strip()
    ]
    records: list[dict[str, object]] = []
    index = 0

    while index + 32 < len(lines):
        if not (lines[index].isdigit() and lines[index + 1:index + 3] == ["AUTOMOVILES", "AUTOMOVIL"]):
            index += 1
            continue

        brand, model, displacement = lines[index + 3:index + 6]
        numeric_fields = lines[index + 5:index + 33]
        if not all(NUMBER.fullmatch(value) for value in numeric_fields):
            index += 1
            continue

        displacement_value = int(float(displacement.replace(",", ".")))
        appraisal_values = numeric_fields[3:]
        years = [
            year
            for year, value in zip(MODEL_YEARS, appraisal_values, strict=True)
            if float(value.replace(",", ".")) > 0
        ]
        if years:
            records.append({
                "id": lines[index],
                "kind": "AUTOMOVIL",
                "make": brand,
                "line": model,
                "displacementCc": displacement_value,
                "years": years,
            })
        index += 33

    if not records:
        raise SystemExit("No se pudieron extraer referencias; revisa la versión del PDF.")

    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    DESTINATION.write_text(json.dumps(records, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    brands = sorted({str(record["make"]) for record in records})
    print(f"Referencias colombianas: {len(records)}")
    print(f"Marcas: {len(brands)}")
    print(f"Suzuki: {sum(record['make'] == 'SUZUKI' for record in records)} referencias")
    print(f"Catálogo escrito en: {DESTINATION}")


if __name__ == "__main__":
    main()
