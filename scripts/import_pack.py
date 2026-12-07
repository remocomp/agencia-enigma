#!/usr/bin/env python3
"""Import reviewed riddles into the library.

  python scripts/import_pack.py editorial/approved/pack.json [--name pack-002]

The input is a JSON array of riddles in the format of editorial/WRITING.md, each with a
"review" block (see editorial/REVIEW.md). Riddles whose review did not pass are skipped.
New riddles get the next case numbers and are written to content/riddles/<name>.json.
Nothing is written unless the whole library still passes the build's checks.
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build  # noqa: E402

DEFAULT_AGE = [8, 11]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--name", help="output file name without .json (default: next pack number)")
    args = ap.parse_args()

    incoming = json.loads(Path(args.file).read_text(encoding="utf-8"))
    library = build.load_library()
    ids = {r["id"] for r in library}
    next_n = max([r.get("n", 0) for r in library] + [0]) + 1
    templates = build.template_ids()

    new, skipped = [], []
    for r in incoming:
        rv = r.get("review") or {}
        if rv.get("verdict") not in ("pass", "fix") or r["id"] in ids:
            skipped.append((r.get("id"), "not approved" if r["id"] not in ids else "already in the library"))
            continue
        r = {k: v for k, v in r.items() if not k.startswith("_")}
        r.setdefault("schema", build.SCHEMA)
        r.setdefault("age", DEFAULT_AGE)
        r.setdefault("alts", [])
        r.setdefault("v", 1)
        r["status"] = "published"
        r["n"] = next_n
        next_n += 1
        new.append(r)

    good, quarantined = build.check_library(library + new, templates)
    bad_new = {r["id"]: quarantined[r["id"]] for r in new if r["id"] in quarantined}
    for rid, why in bad_new.items():
        print(f"REJECTED {rid}:\n  " + "\n  ".join(why), file=sys.stderr)
    new = [r for r in new if r["id"] not in bad_new]
    # Renumber so case numbers stay continuous.
    n0 = max([r.get("n", 0) for r in library] + [0]) + 1
    for i, r in enumerate(new):
        r["n"] = n0 + i

    for rid, why in skipped:
        print(f"skipped {rid}: {why}")
    if not new:
        print("Nothing to import.")
        return
    out_dir = build.CONTENT / "riddles"
    out_dir.mkdir(parents=True, exist_ok=True)
    name = args.name or f"pack-{len(list(out_dir.glob('*.json'))) + 1:03d}"
    out = out_dir / f"{name}.json"
    out.write_text(json.dumps(new, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Imported {len(new)} riddles into {out.relative_to(build.ROOT)} (cases {new[0]['n']} to {new[-1]['n']}).")


if __name__ == "__main__":
    main()
