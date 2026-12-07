#!/usr/bin/env python3
"""Code checks for the logic riddles in candidates/batch-D.json.

One function per riddle id. Each one computes the answer from the facts in the
question (brute force or search), asserts it equals the answer written in the
JSON, and asserts it is the only answer when the riddle claims uniqueness.
Run: python3 logic_checks.py   (exit code 1 on any failure)
"""
import itertools
import json
import os
import sys
from collections import deque
from datetime import date, timedelta
from fractions import Fraction

HERE = os.path.dirname(os.path.abspath(__file__))
BATCH = os.path.join(HERE, "..", "candidates", "batch-D.json")
with open(BATCH, encoding="utf-8") as f:
    RIDDLES = {r["id"].split("-")[0]: r for r in json.load(f)}


def answer(rid, lang="pt"):
    return RIDDLES[rid]["answer"][lang]


def says(rid, *tokens):
    """The written answer (pt and he) must contain the computed result."""
    for lang in ("pt", "he"):
        text = answer(rid, lang)
        for t in tokens:
            assert str(t) in text, f"{rid}: '{t}' not in {lang} answer: {text}"


# ---------------------------------------------------------------- seeds

def G01():
    socks = ["B"] * 10 + ["W"] * 10
    def sure(n):
        return all(len(set(c)) < len(c) for c in itertools.combinations(socks, n))
    n = next(n for n in range(1, 21) if sure(n))
    assert n == 3
    assert "Três" in answer("G01") and "שלושה" in answer("G01", "he")


def G02():
    gap = Fraction(5, 6 - 1)           # 6 strikes span 5 s
    t12 = gap * (12 - 1)
    assert t12 == 11
    says("G02", 11)


def G03():
    # Small family model. Pedro is male and an only child.
    people = {
        "grandpa": {"male": True, "father": None},
        "pedro": {"male": True, "father": "grandpa"},
        "pedro_son": {"male": True, "father": "pedro"},
        "pedro_daughter": {"male": False, "father": "pedro"},
        "cousin": {"male": True, "father": "uncle"},   # unrelated line
        "uncle": {"male": True, "father": "other"},
        "other": {"male": True, "father": None},
    }
    sons_of = lambda p: [x for x, d in people.items() if d["father"] == p and d["male"]]
    my_fathers_son = sons_of(people["pedro"]["father"])
    assert my_fathers_son == ["pedro"]            # only child
    matches = [x for x, d in people.items()
               if d["male"] and d["father"] in my_fathers_son]   # "this man"
    assert matches == ["pedro_son"], matches
    assert "filho do Pedro" in answer("G03") and "הבן של גיל" in answer("G03", "he")


def G04():
    items = ("F", "D", "G", "C")   # farmer, dog, goat, cabbage; 0 = start bank
    def safe(s):
        f, d, g, c = s
        if d == g != f: return False   # dog scares goat
        if g == c != f: return False   # goat eats cabbage
        return True
    def moves(s, forbid_goat_back=False):
        f = s[0]
        for k in (None, 1, 2, 3):
            if k is not None and s[k] != f:
                continue
            if forbid_goat_back and k == 2 and f == 1:
                continue
            n = list(s); n[0] = 1 - f
            if k is not None: n[k] = 1 - f
            n = tuple(n)
            if safe(n):
                yield k, n
    def bfs(forbid=False):
        start, goal = (0, 0, 0, 0), (1, 1, 1, 1)
        dist, q = {start: 0}, deque([start])
        while q:
            s = q.popleft()
            for _, n in moves(s, forbid):
                if n not in dist:
                    dist[n] = dist[s] + 1; q.append(n)
        return dist.get(goal)
    assert bfs() == 7
    assert bfs(forbid=True) is None      # "sem isso não há solução"
    # verify the written plan and the alt plan
    for plan in ([2, None, 1, 2, 3, None, 2], [2, None, 3, 2, 1, None, 2]):
        s = (0, 0, 0, 0)
        for k in plan:
            nxt = dict(moves(s)).get(k)
            assert nxt is not None, (plan, s, k)
            s = nxt
        assert s == (1, 1, 1, 1)
    assert answer("G04").count("cabra") == 3 and "cão" in answer("G04")


def G05():
    A, B = 3, 5
    def nexts(s):
        a, b = s
        yield (A, b); yield (a, B); yield (0, b); yield (a, 0)
        t = min(a, B - b); yield (a - t, b + t)
        t = min(b, A - a); yield (a + t, b - t)
    dist, q = {(0, 0): 0}, deque([(0, 0)])
    while q:
        s = q.popleft()
        for n in nexts(s):
            if n not in dist:
                dist[n] = dist[s] + 1; q.append(n)
    best = min(d for s, d in dist.items() if 4 in s)
    assert best == 6
    # written plan: fill5, 5->3, empty3, 5->3, fill5, 5->3  => (?,4)
    s = (0, 0)
    def pour53(s):
        a, b = s; t = min(b, A - a); return (a + t, b - t)
    def pour35(s):
        a, b = s; t = min(a, B - b); return (a - t, b + t)
    s = (s[0], 5); s = pour53(s); assert s == (3, 2)
    s = (0, s[1]); s = pour53(s); assert s == (2, 0)
    s = (s[0], 5); s = pour53(s); assert s == (3, 4)
    # alt plan: fill3,3->5, fill3,3->5 (1 left), empty5, 3->5, fill3, 3->5
    s = (3, 0); s = pour35(s); s = (3, s[1]); s = pour35(s); assert s == (1, 5)
    s = (s[0], 0); s = pour35(s); s = (3, s[1]); s = pour35(s); assert s == (0, 4)
    says("G05", 4)


def G06():
    def weigh(heavy, left, right):
        l = sum(1 for x in left if x == heavy); r = sum(1 for x in right if x == heavy)
        return "L" if l > r else "R" if r > l else "="
    def strategy(heavy):
        g = [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
        r = weigh(heavy, g[0], g[1])
        grp = g[0] if r == "L" else g[1] if r == "R" else g[2]
        r = weigh(heavy, [grp[0]], [grp[1]])
        return grp[0] if r == "L" else grp[1] if r == "R" else grp[2]
    for h in range(9):
        assert strategy(h) == h
    assert 3 ** 1 < 9 <= 3 ** 2     # one weighing could never be enough
    says("G06", 3)


def G07():
    def strategy(light):
        w = [2 if i == light else 3 for i in range(3)]   # fake coin is lighter
        if w[0] < w[1]: return 0      # left pan goes up
        if w[1] < w[0]: return 1      # right pan goes up
        return 2                      # balanced: the coin left out
    for f in range(3):
        assert strategy(f) == f
    assert "fora" in answer("G07")


def G08():
    h, day = 0, 0
    while True:
        day += 1
        h += 3
        if h >= 10: break
        h -= 2
    assert day == 8
    assert "oitavo" in answer("G08") and "השמיני" in answer("G08", "he")


def G09():
    full = 2 ** 30
    day = next(d for d in range(31) if 2 ** d * 2 == full)
    assert day == 29
    says("G09", 29)


def G10():
    sols = [p for p in range(0, 111) if p + (p + 100) == 110]   # cents
    assert sols == [5]
    says("G10", 5)


def G11():
    per_elf_minutes = Fraction(5 * 5, 5)          # 5 elves, 5 presents, 5 min
    sols = [n for n in range(1, 200) if n * Fraction(100) / per_elf_minutes == 100]
    assert sols == [5]
    assert "Cinco" in answer("G11") and "חמישה" in answer("G11", "he")


def G12():
    pieces, cut = 1, 0
    t = 0
    while pieces < 5:
        pieces += 1; t += 2    # one cut through one piece adds one piece
    assert t == 8
    says("G12", 8)


def G13():
    gap = 6 - 6 // 2
    sols = [s for s in range(0, 41) if 40 - s == gap]
    assert sols == [37]
    says("G13", 37)


def G14():
    sols = [c for c in itertools.combinations(range(1, 300), 3)
            if sum(c) == c[0] * c[1] * c[2]]
    assert sols == [(1, 2, 3)], sols
    # proof that the search bound is enough: a<b<c, abc = a+b+c < 3c  =>  ab < 3
    says("G14", 1, 2, 3)


def G15():
    vals = {1: 8, 2: 88, 3: 888, 4: 8888}
    sols = []
    def rec(k, digits_left, total, used):
        if digits_left == 0:
            if total == 1000: sols.append(tuple(used))
            return
        for d in range(k, 0, -1):
            if d <= digits_left:
                rec(d, digits_left - d, total + vals[d], used + [vals[d]])
    rec(4, 8, 0, [])
    assert sols == [(888, 88, 8, 8, 8)], sols
    says("G15", 888, 88)
    assert answer("G15").count("8") == 8


def G16():
    def age(b, d):
        a = d.year - b.year
        if (d.month, d.day) < (b.month, b.day): a -= 1
        return a
    found = set()
    for year in (2025, 2026, 2027, 2028):
        t = date(year, 1, 1)
        while t.year == year:
            for by in range(year - 14, year - 8):
                b0 = date(2021, 1, 1)
                for k in range(365):
                    bd = b0 + timedelta(days=k)
                    try:
                        b = date(by, bd.month, bd.day)
                    except ValueError:
                        continue
                    if age(b, t - timedelta(days=2)) != 9: continue
                    if (year + 1) - by != 12: continue   # birthday next year is the 12th
                    found.add(((t.month, t.day), (b.month, b.day)))
            t += timedelta(days=1)
    assert found == {((1, 1), (12, 31))}, found
    assert "1 de janeiro" in answer("G16") and "31 de dezembro" in answer("G16")
    assert "1 בינואר" in answer("G16", "he") and "31 בדצמבר" in answer("G16", "he")


def G17():
    def leap(y): return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)
    years = [y for y in range(2013, 2025) if leap(y)]   # after birth .. 12th birthday (2024)
    assert date(2024, 2, 29)  # turns 12 on a real 29 Feb
    assert years == [2016, 2020, 2024]
    says("G17", 3, 2016, 2020, 2024)


def G18():
    possible = []
    for liar in (False, True):
        statement_true = liar              # "I am a liar"
        if statement_true == (not liar):   # truth-tellers say true things, liars false
            possible.append(liar)
    assert possible == []
    assert answer("G18").startswith("Não") and answer("G18", "he").startswith("לא")


def G19():
    times = {"R": 1, "I": 2, "T": 5, "A": 10}
    everyone = frozenset(times)
    import heapq
    start = (everyone, 0)   # people on start side, torch side 0
    dist = {start: 0}
    pq = [(0, 0, start)]
    cnt = 0
    while pq:
        d, _, (left, side) = heapq.heappop(pq)
        if d > dist[(left, side)]: continue
        if not left: best = d; break
        here = left if side == 0 else everyone - left
        for k in (1, 2):
            for grp in itertools.combinations(sorted(here), k):
                cost = max(times[p] for p in grp)
                nl = left - set(grp) if side == 0 else left | set(grp)
                st = (frozenset(nl), 1 - side)
                if d + cost < dist.get(st, 1e9):
                    dist[st] = d + cost; cnt += 1
                    heapq.heappush(pq, (d + cost, cnt, st))
    assert best == 17
    plan = [("R", "I"), ("R",), ("T", "A"), ("I",), ("R", "I")]
    assert sum(max(times[p] for p in g) for g in plan) == 17
    naive = 10 + 1 + 5 + 1 + 2
    assert naive == 19
    says("G19", 17)


def G20():
    sols = [(b, g) for b in range(1, 30) for g in range(1, 30)
            if b - 1 == g and b == 2 * (g - 1)]
    assert sols == [(4, 3)]
    says("G20", 4, 3, 7)


def G21():
    n = len(list(itertools.combinations(range(4), 2)))
    assert n == 6
    says("G21", 6)


def G22():
    days = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
    today = (days.index("sábado") + 2) % 7
    target = days[(today + 2) % 7]
    assert target == "quarta"
    assert answer("G22").lower().startswith("quarta") and "רביעי" in answer("G22", "he")


def G23():
    sols = [(c, r) for c in range(11) for r in range(11) if c + r == 10 and 2 * c + 4 * r == 28]
    assert sols == [(6, 4)]
    says("G23", 6, 4)


def G24():
    per_flight = Fraction(30, 3 - 1)
    t = per_flight * (6 - 1)
    assert t == 75
    says("G24", 75, 15)


def G25():
    seqs = list(itertools.product("HT", repeat=6))
    given = [s for s in seqs if s[:5] == tuple("HHHHH")]
    heads = sum(1 for s in given if s[5] == "H")
    assert Fraction(heads, len(given)) == Fraction(1, 2)
    assert answer("G25").startswith("É igual") and answer("G25", "he").startswith("זה שווה")


def G26():
    # state: sides done per pancake (0,1,2); each minute cook one side of up to 2 different pancakes
    start, goal = (0, 0, 0), (2, 2, 2)
    dist, q = {start: 0}, deque([start])
    while q:
        s = q.popleft()
        for k in (1, 2):
            for grp in itertools.combinations(range(3), k):
                if any(s[i] == 2 for i in grp): continue
                n = list(s)
                for i in grp: n[i] += 1
                n = tuple(n)
                if n not in dist:
                    dist[n] = dist[s] + 1; q.append(n)
    assert dist[goal] == 3
    # written plan
    plan = [(0, 1), (0, 2), (1, 2)]
    s = [0, 0, 0]
    for grp in plan:
        assert len(set(grp)) == len(grp) <= 2
        for i in grp: s[i] += 1
    assert s == [2, 2, 2]
    says("G26", 3)


def G27():
    names = ["Tiago", "Inês", "Rui", "Leonor", "Marta"]
    sols = []
    for perm in itertools.permutations(names):
        pos = {n: i + 1 for i, n in enumerate(perm)}
        if pos["Inês"] != 3: continue
        if pos["Rui"] in (1, 5): continue
        if not pos["Leonor"] < pos["Inês"]: continue
        if pos["Marta"] != pos["Tiago"] + 1: continue
        sols.append(perm)
    assert sols == [("Leonor", "Rui", "Inês", "Tiago", "Marta")], sols
    assert answer("G27") == "Leonor, Rui, Inês, Tiago e Marta."
    assert answer("G27", "he") == "מאיה, איתי, נועה, יואב ותמר."


def G29():
    sols = [x for x in range(5, 150) if x + 2 == 2 * (x - 5)]
    assert sols == [12]
    says("G29", 12)


# ---------------------------------------------------------------- new

def G30():
    labels = ["A", "B", "AB"]           # label on box i
    contents = ["A", "B", "AB"]
    worlds = [p for p in itertools.permutations(contents) if all(p[i] != labels[i] for i in range(3))]
    assert len(worlds) == 2
    def fruits(c): return ["apple", "banana"] if c == "AB" else (["apple"] if c == "A" else ["banana"])
    good = []
    for box in range(3):
        ok = True
        for fruit in ("apple", "banana"):
            consistent = [w for w in worlds if fruit in fruits(w[box])]
            if len(consistent) > 1: ok = False
        good.append(ok)
    assert good == [False, False, True], good   # only the box labelled "AB" works
    # the written mapping: apple -> AB-box=A, B-box=AB, A-box=B
    w = [w for w in worlds if w[2] == "A"][0]
    assert w == ("B", "AB", "A")
    assert answer("G30").startswith("Da caixa que diz «maçãs e bananas»")


def G31():
    start, goal = (1, 1, 0), (1, 1, 1)     # 1 = mouth up
    seen, q = {start}, deque([start])
    while q:
        s = q.popleft()
        for i, j in itertools.combinations(range(3), 2):
            n = list(s); n[i] ^= 1; n[j] ^= 1; n = tuple(n)
            if n not in seen:
                seen.add(n); q.append(n)
    assert goal not in seen
    assert all((3 - sum(s)) % 2 == 1 for s in seen)
    assert answer("G31").startswith("Não") and answer("G31", "he").startswith("לא")


def G32():
    import random
    results = set()
    for seed in range(200):
        rnd = random.Random(seed)
        teams, games = 25, 0
        while teams > 1:
            playing = rnd.randrange(1, teams // 2 + 1)   # any number of games this round
            games += playing; teams -= playing
        results.add(games)
    # also the standard bracket with byes
    teams, games = 25, 0
    while teams > 1:
        g = teams // 2; games += g; teams -= g
    results.add(games)
    assert results == {24}, results
    says("G32", 24)


def G33():
    sols = [w for w in (Fraction(k, 4) for k in range(1, 41)) if w == 1 + w / 2]
    assert sols == [2]
    says("G33", 2)


def G34():
    L_train, L_tunnel, v = 200, 200, 200
    t = Fraction(L_train + L_tunnel, v)
    assert t == 2
    says("G34", 2)


def G35():
    for rui in range(0, 50):
        ines = rui + 6
        sols = [k for k in range(0, ines + 1) if ines - k == rui + k]
        assert sols == [3]
    says("G35", 3)


def G36():
    best = None
    for n in range(1, 10):
        for boys in range(n + 1):
            girls = n - boys
            ok = all([
                boys == 0 or (boys - 1 >= 1 and girls >= 1),
                girls == 0 or (boys >= 1 and girls - 1 >= 1),
                n > 0,
            ])
            if ok:
                best = (n, boys, girls); break
        if best: break
    assert best == (4, 2, 2), best
    says("G36", 4, 2)


def G37():
    # rope [0,1]; folded at 1/2, points x and 1-x lie together; folded length 1/2.
    # cut halfway between fold (folded coord 1/2) and ends (folded coord 0): folded coord 1/4
    c = Fraction(1, 4)
    cuts = sorted({c, 1 - c})
    pieces = len(cuts) + 1
    assert pieces == 3
    says("G37", 3)


# ---------------------------------------------------------------- run

def main():
    checks = [(n, f) for n, f in globals().items() if n[:1] == "G" and n[1:].isdigit() and callable(f)]
    checks.sort()
    missing = sorted(set(RIDDLES) - {n for n, _ in checks})
    failed = 0
    for name, fn in checks:
        try:
            if name not in RIDDLES:
                raise AssertionError("no riddle with this id in batch-D.json")
            fn()
            print(f"{RIDDLES[name]['id']}: OK")
        except Exception as e:
            failed += 1
            print(f"{name}: FAIL {type(e).__name__}: {e}")
    for m in missing:
        failed += 1
        print(f"{RIDDLES[m]['id']}: FAIL no check")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
