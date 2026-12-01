# Turns BLS_4_0_Daten_2025_DE.xlsx from https://blsdb.de/assets/uploads/BLS_4_0_2025_DE.zip into src/bls.json:
# nix shell --impure --expr 'with import <nixpkgs> {}; python3.withPackages (p: [p.openpyxl])' -c python3 scripts/bls.py BLS_4_0_Daten_2025_DE.xlsx > src/bls.json
import json, sys, openpyxl

rows = openpyxl.load_workbook(sys.argv[1], read_only=True).active.iter_rows(values_only=True)
head = next(rows)
cols = [next(i for i, c in enumerate(head) if c.startswith(p + " ")) for p in ("ENERCC", "PROT625", "CHO", "FAT")]
num = lambda v: round(v, 1) if isinstance(v, (int, float)) else 0
foods = [[r[0], r[1], r[2], *(num(r[i]) for i in cols)] for r in rows if r[0]]
print(json.dumps(foods, ensure_ascii=False, separators=(",", ":")).replace("],[", "],\n["))
