#!/usr/bin/env python3
"""Validate the riddle library, generate narration, and assemble the static site in ./site.

Usage:
  python scripts/build.py --check                # validate only (tests, CI first step)
  python scripts/build.py --tts                  # also create missing narration with edge-tts (CI)
  python scripts/build.py --allow-missing-audio  # local preview without narration

A riddle with any failed check, a duplicate, or missing narration is quarantined (left out
of the release), never shipped half working. If nothing survives, the build fails and the
live release stays as it is.
"""
import argparse
import asyncio
import hashlib
import json
import os
import re
import shutil
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
CONTENT = ROOT / "content"
AUDIO = ROOT / "audio"
SITE = ROOT / "site"

SCHEMA = 1
LANGS = ["pt", "he"]
# Hebrew narration is required (he listens to Hebrew; he reads Portuguese). A missing Portuguese
# clip falls back to the tablet's pt-PT voice and is generated again on the next build.
REQUIRED_AUDIO = ["he"]
VOICES = {"he": "he-IL-HilaNeural", "pt": "pt-PT-RaquelNeural"}
RATE = "+0%"  # the app slows playback itself (0.75 by default)
CATS = {"lateral", "mystery", "logic", "detail", "visual"}
MECHS = {
    "false-assumption", "hidden-meaning", "contradiction", "both-true", "simple-explanation",
    "use-given-info", "unusual-perspective", "worst-case", "intervals", "relationships",
    "overlapping-categories", "intuition-trap", "reversal", "systematic-search", "pattern",
    "careful-reading", "physical-reasoning", "slip-of-tongue", "illusion", "paradox",
}
MAX_WORDS = {"title": 7, "q": 75, "hint": 26, "answer": 50, "why": 80}
MIN_OVERALL = 8.5
SCORE_KEYS = ["validity", "fairness", "surprise", "originality", "clarity", "age", "satisfaction"]
# Brazilian forms that must never appear in the European Portuguese text.
BRAZILIAN = re.compile(r"\b(você|vocês|ônibus|trem|geladeira|garota|garoto|celular|sorvete|banheiro|café da manhã|time de futebol|legal!)\b", re.I)
# Vowel points and cantillation only; the maqaf and other Hebrew punctuation are fine.
NIKUD_RE = re.compile("[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]")
HEBREW_RE = re.compile("[א-ת]")


def template_ids():
    src = (APP / "art.js").read_text(encoding="utf-8")
    block = src.split("export const TEMPLATES = {", 1)[1].split("};", 1)[0]
    return set(re.findall(r"^\s*'?([a-z0-9-]+)'?\s*[:,]", block, re.M))


def audio_path(lang, text):
    h = hashlib.sha1(f"{VOICES[lang]}|{RATE}|{text}".encode("utf-8")).hexdigest()[:16]
    return f"audio/{lang}/{h}.mp3"


def strip_nikud(s):
    return NIKUD_RE.sub("", s)


def same_text(pointed, plain):
    """True if the pointed text is the plain text with vowel points added. Pointed Hebrew
    may drop the helper letters alef, vav and yod; nothing else may change."""
    drop = str.maketrans("", "", "אוי")
    return pointed != plain and strip_nikud(pointed).translate(drop) == plain.translate(drop)


class Problems(list):
    def add(self, where, msg):
        self.append(f"{where}: {msg}")


def words(s):
    return len(s.split())


def check_loc(obj, where, probs, limit=None):
    if not isinstance(obj, dict):
        probs.add(where, "missing text")
        return
    for lang in LANGS:
        v = obj.get(lang)
        if not isinstance(v, str) or not v.strip():
            probs.add(where, f"missing {lang}")
            continue
        if limit and lang == "pt" and words(v) > limit:
            probs.add(where, f"too long ({words(v)} words, limit {limit})")
    pt, he = obj.get("pt") or "", obj.get("he") or ""
    if BRAZILIAN.search(pt):
        probs.add(where, f"Brazilian Portuguese word: {BRAZILIAN.search(pt).group(0)}")
    if he and NIKUD_RE.search(he):
        probs.add(where, "Hebrew must be written without nikud (the build adds it)")
    if he and not HEBREW_RE.search(he):
        probs.add(where, "Hebrew text has no Hebrew letters")


def narration_items(r):
    items = {"title": r["title"], "q": r["q"], "answer": r["answer"], "why": r["why"]}
    for i, h in enumerate(r["hints"]):
        items[f"hints.{i}"] = h
    for i, a in enumerate(r.get("alts") or []):
        items[f"alts.{i}"] = a
    return items


def validate(r, probs, templates):
    w = f"riddle {r.get('id', '?')}"
    if not isinstance(r.get("id"), str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]{2,60}", r.get("id", "")):
        probs.add(w, "id must be letters, digits and dashes")
    if r.get("schema") != SCHEMA:
        probs.add(w, f"schema must be {SCHEMA}")
    if not isinstance(r.get("n"), int) or r["n"] < 1:
        probs.add(w, "needs a positive whole number n (its case number)")
    if r.get("status") != "published":
        probs.add(w, "status is not 'published'")
    if r.get("cat") not in CATS:
        probs.add(w, f"cat must be one of {sorted(CATS)}")
    if r.get("mech") not in MECHS:
        probs.add(w, "unknown mech")
    if r.get("level") not in (1, 2, 3, 4, 5):
        probs.add(w, "level must be 1 to 5")
    age = r.get("age")
    if not (isinstance(age, list) and len(age) == 2 and all(isinstance(a, int) for a in age) and 5 <= age[0] <= age[1] <= 14):
        probs.add(w, "age must be [min, max]")
    if not isinstance(r.get("sticker"), str) or not r["sticker"].strip() or len(r["sticker"]) > 8:
        probs.add(w, "needs one emoji sticker")
    if not isinstance(r.get("family"), str) or not r["family"].strip():
        probs.add(w, "needs a family (the core trick, for duplicate checks)")
    if not isinstance(r.get("v"), int):
        probs.add(w, "needs a content version v")
    if not isinstance(r.get("source"), str) or not r["source"].strip():
        probs.add(w, "needs source and licensing information")
    check_loc(r.get("title"), f"{w}.title", probs, MAX_WORDS["title"])
    check_loc(r.get("q"), f"{w}.q", probs, MAX_WORDS["q"])
    hints = r.get("hints")
    if not isinstance(hints, list) or len(hints) != 2:
        probs.add(w, "needs exactly 2 hints")
    else:
        for i, h in enumerate(hints):
            check_loc(h, f"{w}.hints.{i}", probs, MAX_WORDS["hint"])
    check_loc(r.get("answer"), f"{w}.answer", probs, MAX_WORDS["answer"])
    check_loc(r.get("why"), f"{w}.why", probs, MAX_WORDS["why"])
    alts = r.get("alts", [])
    if not isinstance(alts, list):
        probs.add(w, "alts must be a list")
    else:
        for i, a in enumerate(alts):
            check_loc(a, f"{w}.alts.{i}", probs, MAX_WORDS["answer"])
    for key in ("visual", "answerVisual"):
        v = r.get(key)
        if v is not None and (not isinstance(v, dict) or v.get("t") not in templates):
            probs.add(w, f"{key} uses an unknown picture template")
    if r.get("cat") == "visual" and not r.get("visual"):
        probs.add(w, "visual puzzles need a picture")
    # Editorial review must have passed.
    rv = r.get("review")
    if not isinstance(rv, dict):
        probs.add(w, "missing review results")
    else:
        sc = rv.get("scores") or {}
        if any(not isinstance(sc.get(k), (int, float)) for k in SCORE_KEYS):
            probs.add(w, "review scores incomplete")
        if not isinstance(rv.get("overall"), (int, float)) or rv["overall"] < MIN_OVERALL:
            probs.add(w, f"overall review score below {MIN_OVERALL}")
        passes = rv.get("pass") or {}
        for k in ("logic", "fairness", "translation"):
            if passes.get(k) is not True:
                probs.add(w, f"review check '{k}' did not pass")
    # The answer must not be sitting inside a hint.
    for lang in LANGS:
        ans = ((r.get("answer") or {}).get(lang) or "").strip().rstrip(".!").lower()
        if len(ans) > 12:
            for field in (hints if isinstance(hints, list) else []):
                if isinstance(field, dict) and ans in (field.get(lang) or "").lower():
                    probs.add(w, f"the {lang} answer appears word for word in a hint")


def trigrams(s):
    s = re.sub(r"[^a-záàâãçéêíóôõúü0-9 ]", " ", s.lower())
    s = re.sub(r"\s+", " ", s)
    return {s[i:i + 3] for i in range(len(s) - 2)}


def similarity(a, b):
    ta, tb = trigrams(a), trigrams(b)
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / len(ta | tb)


SIMILAR = 0.55


def text_key(r):
    """Question plus answer: two riddles are duplicates when both are alike."""
    return ((r.get("q") or {}).get("pt", "") + " " + (r.get("answer") or {}).get("pt", "")).strip()


def load_library():
    out = []
    for p in sorted((CONTENT / "riddles").glob("*.json")):
        data = json.loads(p.read_text(encoding="utf-8"))
        for r in data if isinstance(data, list) else [data]:
            r["_file"] = p.name
            out.append(r)
    return out


def check_library(raw, templates):
    """Returns (good riddles, quarantined dict)."""
    quarantined = {}
    good = []
    seen_ids, seen_n, seen_family = {}, {}, {}
    for r in sorted(raw, key=lambda x: (x.get("n") if isinstance(x.get("n"), int) else 10 ** 6)):
        p = Problems()
        validate(r, p, templates)
        rid = r.get("id")
        if rid in seen_ids:
            p.add(f"riddle {rid}", "duplicate id")
        if r.get("n") in seen_n:
            p.add(f"riddle {rid}", f"same case number n={r.get('n')} as {seen_n[r.get('n')]}")
        fam = (r.get("family") or "").strip().lower()
        if fam and fam in seen_family:
            p.add(f"riddle {rid}", f"same trick family '{fam}' as {seen_family[fam]}")
        q = text_key(r)
        for other in good:
            if r.get("cat") == "visual" and other.get("cat") == "visual":
                continue  # picture puzzles share short question forms; their family tells them apart
            sim = similarity(q, text_key(other))
            if sim >= SIMILAR:
                p.add(f"riddle {rid}", f"question {sim:.0%} similar to {other['id']} (duplicate?)")
                break
        if p:
            quarantined[rid] = list(p)
            continue
        seen_ids[rid] = True
        seen_n[r["n"]] = rid
        seen_family[fam] = rid
        good.append(r)
    return good, quarantined


async def synth(jobs, attempts=4):
    import edge_tts  # only needed with --tts

    sem = asyncio.Semaphore(3)

    async def one(lang, text, path):
        out = ROOT / path
        out.parent.mkdir(parents=True, exist_ok=True)
        tmp = out.with_suffix(".part")
        for n in range(attempts):
            try:
                async with sem:
                    await asyncio.wait_for(
                        edge_tts.Communicate(text, VOICES[lang], rate=RATE).save(str(tmp)), timeout=45)
                if tmp.stat().st_size > 1000:
                    tmp.replace(out)
                    return True
            except Exception as e:  # network or service change
                print(f"  tts retry {n + 1} for {path}: {e}", file=sys.stderr)
                await asyncio.sleep(6 * (n + 1))
        return False

    return await asyncio.gather(*(one(*j) for j in jobs))


def hebrew_strings(obj):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "he" and isinstance(v, str):
                yield v
            elif k not in ("audio", "review"):
                yield from hebrew_strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from hebrew_strings(v)


PUBLIC_FIELDS = ["id", "n", "cat", "mech", "level", "age", "sticker", "title", "q", "hints", "answer", "why",
                 "alts", "visual", "answerVisual", "v"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tts", action="store_true", help="generate missing narration with edge-tts")
    ap.add_argument("--allow-missing-audio", action="store_true", help="local preview without narration")
    ap.add_argument("--check", action="store_true", help="validate only; exit 1 if anything is quarantined")
    args = ap.parse_args()

    templates = template_ids()
    ui = json.loads((CONTENT / "ui.json").read_text(encoding="utf-8"))
    probs = Problems()
    for k, v in ui.items():
        check_loc(v, f"ui.{k}", probs)
    for cat in CATS:
        if f"cat.{cat}" not in ui:
            probs.add("ui", f"missing name for category {cat}")
    if probs:
        print("Build stopped:\n  " + "\n  ".join(probs), file=sys.stderr)
        sys.exit(1)

    raw = load_library()
    good, quarantined = check_library(raw, templates)
    for rid, why in quarantined.items():
        print(f"QUARANTINED {rid}:\n  " + "\n  ".join(why), file=sys.stderr)
    if args.check:
        print(f"{len(good)} riddles pass, {len(quarantined)} quarantined.")
        sys.exit(1 if quarantined or not good else 0)

    # Narration
    wanted = []
    for r in good:
        for loc in narration_items(r).values():
            for lang in LANGS:
                wanted.append((lang, loc[lang], audio_path(lang, loc[lang])))
    for k, v in ui.items():
        if v.get("speak"):
            for lang in LANGS:
                wanted.append((lang, v[lang], audio_path(lang, v[lang])))
    missing = sorted({j for j in wanted if not (ROOT / j[2]).exists()})
    if missing and args.tts:
        print(f"Generating {len(missing)} narration clips…")
        asyncio.run(synth(missing))
    have = lambda p: (ROOT / p).exists()

    bundle_riddles = []
    for r in good:
        audio, incomplete = {}, []
        for field, loc in narration_items(r).items():
            audio[field] = {}
            for lang in LANGS:
                p = audio_path(lang, loc[lang])
                if have(p):
                    audio[field][lang] = p
                elif lang in REQUIRED_AUDIO:
                    incomplete.append(f"{field}/{lang}")
        if incomplete and not args.allow_missing_audio:
            quarantined[r["id"]] = [f"missing narration: {', '.join(incomplete[:4])}…"]
            print(f"QUARANTINED {r['id']}: missing narration", file=sys.stderr)
            continue
        pub = {k: r[k] for k in PUBLIC_FIELDS if k in r and r[k] is not None}
        pub["audio"] = audio
        bundle_riddles.append(pub)

    ui_audio = {}
    for k, v in ui.items():
        if v.get("speak"):
            ui_audio[k] = {lang: audio_path(lang, v[lang]) for lang in LANGS if have(audio_path(lang, v[lang]))}

    if not bundle_riddles:
        print("Build stopped: no riddle passed the checks.", file=sys.stderr)
        sys.exit(1)

    nikud_all = {}
    nk = CONTENT / "nikud.json"
    if nk.exists():
        nikud_all = json.loads(nk.read_text(encoding="utf-8"))
    used_he = set(hebrew_strings({"ui": ui, "riddles": bundle_riddles}))
    nikud = {k: v for k, v in nikud_all.items() if k in used_he and v and same_text(v, k)}

    sha = os.environ.get("GITHUB_SHA", "")[:7] or "local"
    release = time.strftime("%Y%m%d-%H%M%S", time.gmtime()) + "-" + sha
    bundle = {"schema": SCHEMA, "release": release, "ui": ui, "uiAudio": ui_audio, "nikud": nikud,
              "riddles": sorted(bundle_riddles, key=lambda r: r["n"])}

    if SITE.exists():
        shutil.rmtree(SITE)
    shutil.copytree(APP, SITE)
    (SITE / "sw.js").write_text((APP / "sw.js").read_text(encoding="utf-8").replace("__RELEASE__", release), encoding="utf-8")
    (SITE / "content").mkdir()
    (SITE / "content" / "bundle.json").write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    used = set()
    for r in bundle_riddles:
        for per in r["audio"].values():
            used.update(per.values())
    for per in ui_audio.values():
        used.update(per.values())
    for p in sorted(used):
        dst = SITE / p
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / p, dst)
    (SITE / ".nojekyll").write_text("")

    files = ["./"] + sorted(
        str(p.relative_to(SITE)).replace(os.sep, "/")
        for p in SITE.rglob("*")
        if p.is_file() and p.name not in ("sw.js", ".nojekyll", "release.json")
        and not str(p.relative_to(SITE)).startswith("audio")  # narration is cached on demand
    )
    (SITE / "release.json").write_text(json.dumps({"release": release, "schema": SCHEMA, "files": files}, indent=1), encoding="utf-8")

    cats = {}
    for r in bundle_riddles:
        cats[r["cat"]] = cats.get(r["cat"], 0) + 1
    print(f"Nikud: {len(nikud)} of {len(used_he)} Hebrew texts pointed.")
    print(f"Release {release}: {len(bundle_riddles)} riddles {cats}, {len(used)} narration clips, "
          f"{len(quarantined)} quarantined, {len(files)} files.")


if __name__ == "__main__":
    main()
