# Agência Enigma

A riddle app for Or (9): every riddle is a case for a young detective. European Portuguese by default, with Hebrew for reading and listening, narration in both languages, and nikud on the Hebrew text. No accounts, no ads, no trackers, no running costs.

Live: https://remocomp.github.io/agencia-enigma/

## How it plays

- Opens straight into a case. He reads or listens, thinks as long as he likes, takes up to two hints, then reveals the solution with its explanation.
- Up to 5 new cases a day (Lisbon time). Closed cases can be replayed from the album at any time.
- Every closed case earns a sticker in the album (gold for hard ones). Closed cases raise his detective rank, from Recruta to Chefe da Agência.
- "Desafiar um adulto" shows a solved case big on the screen so he can test a grown up; each challenge adds a star to that sticker.
- After a solution he can say whether he solved it and whether he liked it. The next cases lean toward the categories he enjoys and toward his level (starting at 3 of 5, with an occasional harder one). A case marked "a resposta não faz sentido" leaves normal play; Settings can bring those back.
- The language buttons at the top switch reading and listening separately, in the middle of a case, without losing hints or the solution.
- Settings: languages, nikud on or off, voice speed (very slow 0.6, slow 0.75, normal 1.0), voice test, backup to a file and restore.

## How it is built

- `content/riddles/*.json`: the published library, one object per riddle in both languages, with its review results. `content/ui.json`: interface text.
- `app/`: the static web app (no framework, no build step). `logic.js` holds the game rules, `art.js` the owl, badges and picture puzzles.
- `scripts/build.py`: validates every riddle (schema, lengths, European Portuguese, Hebrew written without nikud, review passed, duplicate tricks, similar questions), creates missing narration with edge-tts, and assembles the site. A riddle that fails any check or lacks narration is quarantined and left out.
- `scripts/nikud.py`: adds nikud with Dicta's open model; results are kept in `content/nikud.json`.
- `.github/workflows/deploy.yml`: on every push to `main`, runs the tests and the code checks, adds nikud and narration, and publishes to GitHub Pages.

## Adding riddles

See `editorial/README.md`. In short: write with `editorial/WRITING.md`, review blind and then adversarially with `editorial/REVIEW.md` in a separate chat, import with `scripts/import_pack.py`, push.

## Local check

```
node --test tests/*.test.mjs
python3 editorial/checks/logic_checks.py
python3 scripts/build.py --allow-missing-audio
cd site && python3 -m http.server 8765
```

## Cost

Public repository on GitHub Pages and GitHub Actions: free. Narration is generated once at build time with the free edge-tts voices (he-IL Hila, pt-PT Raquel) and stored as files; nothing is called while he plays. If a clip is missing, the app uses the tablet's own voice only when it has the right language, and says so instead of reading with the wrong accent.
