#!/usr/bin/env python3
"""Add nikud (vowel points) to every Hebrew text, using Dicta's open model
(dicta-il/dictabert-large-char-menaked, CC BY 4.0). Results are stored in
content/nikud.json, so each text is processed once.

  python scripts/nikud.py --check   # exit 1 if some Hebrew text has no nikud yet
  python scripts/nikud.py           # fill in the missing ones
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
OUT = CONTENT / "nikud.json"
sys.path.insert(0, str(ROOT / "scripts"))
from build import hebrew_strings, same_text  # noqa: E402


def all_hebrew():
    ui = json.loads((CONTENT / "ui.json").read_text(encoding="utf-8"))
    riddles = [r for p in sorted((CONTENT / "riddles").glob("*.json")) for r in json.loads(p.read_text(encoding="utf-8"))]
    return sorted(set(hebrew_strings({"ui": ui, "riddles": riddles})))


def main():
    have = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    texts = all_hebrew()
    missing = [t for t in texts if t not in have]
    if "--check" in sys.argv:
        print(f"{len(missing)} Hebrew texts without nikud")
        sys.exit(1 if missing else 0)
    if not missing:
        print("Nothing to do.")
        return
    import torch
    from transformers import AutoModel, AutoTokenizer

    name = "dicta-il/dictabert-large-char-menaked"
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModel.from_pretrained(name, trust_remote_code=True)
    model.eval()
    bad = 0
    with torch.no_grad():
        for i in range(0, len(missing), 8):
            batch = missing[i:i + 8]
            out = model.predict(batch, tok)
            for src, res in zip(batch, out):
                res = res if isinstance(res, str) else str(res)
                # keep only output that has points and is the same text underneath
                if same_text(res, src):
                    have[src] = res
                else:
                    bad += 1
            print(f"  {min(i + 8, len(missing))}/{len(missing)}")
    keep = set(texts)
    have = {k: v for k, v in sorted(have.items()) if k in keep}
    OUT.write_text(json.dumps(have, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Pointed {len(missing) - bad} texts, rejected {bad}.")


if __name__ == "__main__":
    main()
