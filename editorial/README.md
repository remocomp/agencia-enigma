# Editorial workflow

The parent never has to write, check or approve riddles. This folder is how new ones are made with an AI chat or development environment, without any paid API.

1. **Write.** Paste `WRITING.md` into a chat and ask for a batch, for example "20 new riddles, mostly mysteries and logic, ids N100 onward, tricks not already in this list:" followed by the families in `content/riddles/`. Save the JSON as `candidates/batch-X.json`.
2. **Blind solve.** `python3 scripts/blind.py editorial/candidates/batch-X.json > editorial/review/blind-X.json`. In a NEW chat, give only that file and the pass 1 part of `REVIEW.md`. Save the answers as `review/pass1-X.json`.
3. **Adversarial review.** In the same review chat, give `review/PASS2.md` and the candidates file. Save the result as `review/review-X.json`.
4. **Code checks.** For any puzzle with numbers or rules, add a function to `checks/logic_checks.py` that computes the answer from the facts.
5. **Merge.** `python3 scripts/apply_review.py X` writes `approved/batch-X.json` and records rejects with their reasons in `rejected.json`.
6. **Import.** `python3 scripts/import_pack.py editorial/approved/batch-X.json` adds the riddles that pass every build check to `content/riddles/` with new case numbers.
7. **Publish.** Commit and push to `main`. The build adds nikud and narration and updates the app; the tablet picks up the new version the next time it opens, without losing progress.

Files:

- `seeds.md`: the idea list used for the first library (contains answers).
- `candidates/`: writer output, unreviewed.
- `review/`: blind files, pass 1 answers and adversarial reviews.
- `approved/`: reviewed riddles ready to import.
- `rejected.json`: every rejected riddle and why, so the same idea is not tried again by accident.
- `checks/`: code that verifies logic and counting puzzles; CI runs it on every push.
