#!/usr/bin/env python3
"""Merge a batch of candidates with its blind + adversarial review.

  python scripts/apply_review.py A

Reads editorial/candidates/batch-A.json, editorial/review/pass1-A.json and
editorial/review/review-A.json. Writes editorial/approved/batch-A.json (riddles with verdict
pass or fix, fixes applied, review block attached) and appends rejects to
editorial/rejected.json with the reasons. Optional editorial/review/override-A.json can hold
the editor's final decisions: {"<id>": {"verdict": "reject", "note": "..."}} or replacement fields.
"""
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ED = ROOT / "editorial"
FIXABLE = {"title", "q", "hints", "answer", "why", "alts", "sticker", "level", "mech", "visual", "answerVisual", "family"}


def load(p, default=None):
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def main():
    b = sys.argv[1]
    cands = load(ED / "candidates" / f"batch-{b}.json")
    pass1 = {x["id"]: x for x in load(ED / "review" / f"pass1-{b}.json", [])}
    review = {x["id"]: x for x in load(ED / "review" / f"review-{b}.json", [])}
    override = load(ED / "review" / f"override-{b}.json", {})
    checked = set(load(ED / "checks" / "checked.json", []))
    approved, rejected = [], []
    for r in cands:
        rid = r["id"]
        rv = review.get(rid)
        if not rv:
            rejected.append({"id": rid, "batch": b, "why": ["not reviewed"]})
            continue
        ov = override.get(rid, {})
        verdict = ov.get("verdict", rv.get("verdict"))
        if verdict == "reject":
            rejected.append({"id": rid, "batch": b, "why": rv.get("flaws", []) + ([ov["note"]] if ov.get("note") else []),
                             "note": rv.get("note")})
            continue
        out = dict(r)
        for k, v in (rv.get("fix") or {}).items():
            if k in FIXABLE:
                out[k] = v
        for k, v in ov.items():
            if k in FIXABLE:
                out[k] = v
        out["source"] = out.get("source") or "original"
        out["review"] = {
            "verdict": verdict,
            "blindAnswer": pass1.get(rid, {}).get("blindAnswer"),
            "blindMatched": rv.get("blindMatched"),
            "flawsFound": rv.get("flaws", []),
            "scores": rv.get("scores"),
            "overall": rv.get("overall"),
            "pass": rv.get("pass"),
            "codeCheck": rid in checked,
            "reviewer": "separate AI reviewer: blind solve first, then adversarial review",
            "editorNote": ov.get("note"),
            "date": date.today().isoformat(),
        }
        approved.append(out)
    (ED / "approved").mkdir(exist_ok=True)
    (ED / "approved" / f"batch-{b}.json").write_text(json.dumps(approved, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    rej_path = ED / "rejected.json"
    old = [x for x in load(rej_path, []) if x.get("batch") != b]
    rej_path.write_text(json.dumps(old + rejected, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"batch {b}: {len(approved)} approved, {len(rejected)} rejected")


if __name__ == "__main__":
    main()
