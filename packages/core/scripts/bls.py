# Turns BLS_4_0_Daten_2025_DE.xlsx from https://blsdb.de/assets/uploads/BLS_4_0_2025_DE.zip into src/bls.json,
# one column per nutrient with a bls code, in the order and unit of src/nutrients.ts:
# nix shell --impure --expr 'with import <nixpkgs> {}; python3.withPackages (p: [p.openpyxl])' -c python3 scripts/bls.py BLS_4_0_Daten_2025_DE.xlsx > src/bls.json
import json, os, re, sys, openpyxl

wanted = re.findall(r'unit: "(\S+)", bls: "(\S+)"', open(os.path.join(os.path.dirname(__file__), "../src/nutrients.ts")).read())
scale = {"kcal": 1, "g": 1, "mg": 1e3, "µg": 1e6}
rows = openpyxl.load_workbook(sys.argv[1], read_only=True).active.iter_rows(values_only=True)
head = next(rows)
cols = []
for unit, code in wanted:
    i, c = next((i, c) for i, c in enumerate(head) if c.startswith(code + " "))
    cols.append((i, scale[unit] / scale[re.search(r"\[(\S+)/100g\]", c)[1]]))
num = lambda v, f: float(f"{v * f:.3g}") if isinstance(v, (int, float)) else None
foods = [[r[0], r[1], r[2], *(num(r[i], f) for i, f in cols)] for r in rows if r[0]]
print(json.dumps(foods, ensure_ascii=False, separators=(",", ":")).replace("],[", "],\n[").replace(".0,", ",").replace(".0]", "]"))
