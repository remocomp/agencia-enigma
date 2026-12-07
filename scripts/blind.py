#!/usr/bin/env python3
"""Make the blind-review file: only ids and questions, no answers, hints or explanations.

  python scripts/blind.py editorial/candidates/batch-A.json > editorial/review/blind-A.json
"""
import json
import sys

PICTURES = {
    "squares-3x3": "a 3 by 3 grid of equal squares drawn with lines",
    "triangles-3": "a large triangle divided into 9 equal small triangles, in 3 rows",
    "gears-row-5": "five gears in a row, numbered 1 to 5, each touching the next; an arrow shows gear 1 turning clockwise",
    "gears-ring-3": "three gears placed in a triangle, each touching the other two",
    "mirror-clock": "a clock without numbers seen in a mirror; the short hand points right, the long hand points up",
    "muller-lyer": "two horizontal lines A and B of equal length; A has arrow heads pointing inward, B has arrow tails pointing outward",
    "ebbinghaus": "two equal orange circles: A surrounded by big blue circles, B surrounded by small blue circles",
    "nine-dots": "nine dots in a 3 by 3 square",
    "six-glasses": "six glasses in a row, numbered 1 to 6; glasses 1, 2, 3 are full and 4, 5, 6 are empty",
    "eight-half": "a big digit 8",
    "die-top": "a die seen from above at an angle: 2 dots on top, 1 dot on the left side, 3 dots on the right side",
    "coin-roll": "two equal coins touching; a dashed circle path shows one coin rolling around the other",
    "same-grey": "two grey squares A and B of exactly the same colour, on a background that goes from dark (left) to light (right)",
    "repeated-word": "a triangle with text inside. Portuguese: 'LISBOA NA' on one line and 'NA PRIMAVERA' on the next. Hebrew: 'יום הולדת' on one line and 'הולדת שמח' on the next",
}


def main():
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    out = []
    for r in data:
        item = {"id": r["id"], "pt": r["q"]["pt"], "he": r["q"]["he"]}
        if r.get("visual"):
            item["picture"] = PICTURES.get(r["visual"]["t"], r["visual"]["t"])
            if r["visual"].get("text"):
                item["picture"] += ". Exact text shown: " + json.dumps(r["visual"]["text"], ensure_ascii=False)
        out.append(item)
    json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
    print()


if __name__ == "__main__":
    main()
