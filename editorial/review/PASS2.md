# Pass 2 instructions (adversarial review)

Your pass 1 answers are saved; do not change them. Now open the full candidates file named in the message (it has the intended answers, hints and explanations) and read /home/claude/agencia-enigma/editorial/REVIEW.md and /home/claude/agencia-enigma/editorial/WRITING.md (the rules the writers had to follow).

For EACH riddle, act as a highly critical editor and try to prove it is flawed, using everything listed in REVIEW.md pass 2. Compare the intended answer with your blind answer and your otherAnswers: an unintended answer that fits the wording equally well is a real flaw, unless the riddle's alts already accept it and the riddle is still satisfying. For mysteries, a clue that is only suspicious is a flaw. Check both languages separately: natural European Portuguese (tu form, no Brazilian words), natural Hebrew addressed to a boy, same logic and difficulty, no answer leaked by wording or grammatical gender, hints that do not add missing facts, a title and sticker emoji that do not give the answer away. Check any science claim.

Write a JSON array to the review file named in the message, one object per riddle:

{
 "id": "...",
 "blindMatched": true/false,            // did your pass 1 answer match the intended one
 "flaws": ["..."],                      // concrete problems found, empty if none
 "verdict": "pass" | "fix" | "reject",
 "fix": { ... },                         // only for "fix": replacement fields in the same format as the candidate, e.g. {"q": {"pt": "...", "he": "..."}, "hints": [{...},{...}], "alts": [...]}. Write the complete corrected field in BOTH languages (Hebrew without nikud).
 "scores": {"validity": n, "fairness": n, "surprise": n, "originality": n, "clarity": n, "age": n, "satisfaction": n},
 "overall": n,                          // 1-10, one decimal; judge the riddle AFTER your fix if verdict is fix
 "pass": {"logic": true/false, "fairness": true/false, "translation": true/false},  // after your fix
 "note": "one line"
}

Be strict: the app should rather have fewer riddles than one weak or broken one. "pass" and "fix" need overall >= 8.5 with logic, fairness and translation all true after the fix; otherwise "reject". Do not fix a riddle by changing its core trick; reject it instead.

Check the file parses with python3 json.load. Reply with counts of pass, fix, reject and one line per reject. Nothing else.
