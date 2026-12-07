# Reviewing riddles (blind, then adversarial)

Every candidate goes through two passes by a reviewer who did NOT write it. In a chat, use a fresh conversation for the review, never the one that wrote the riddles.

## Pass 1: blind solving

The reviewer receives only the questions (`python scripts/blind.py <candidates.json>` makes that file) and, for each one, writes:

- `blindAnswer`: the answer they reach on their own.
- `otherAnswers`: every other answer a clever 9 year old could reasonably give that also fits the wording.
- `firstImpression`: one line, was it fun, too easy, confusing?

They do not see the intended answers until pass 1 is saved.

## Pass 2: adversarial review

Now the reviewer gets the full riddles and tries to prove each one is flawed:

- missing information, contradictions, arbitrary assumptions, wrong logic, wrong science;
- unfair wording, needless complexity, knowledge a 9 year old does not have;
- unintended alternative solutions (compare with `otherAnswers` from pass 1);
- an answer that is technically possible but unsatisfying, or far too obvious;
- for mysteries: a clue that is only suspicious, not conclusive;
- repetition of a trick already used by another riddle;
- translation: the Hebrew and the Portuguese each read naturally, keep the same logic, difficulty and surprise, and neither gives the answer away (watch grammatical gender);
- Portuguese is European, never Brazilian; Hebrew has no nikud (it is added automatically);
- hints: hint 1 nudges, hint 2 is stronger, neither adds missing information or gives the answer;
- the sticker emoji and the title do not give the answer away.

Then scores from 1 to 10: validity, fairness, surprise, originality, clarity, age, satisfaction, and `overall`.

Verdict for each riddle:

- `pass`: publish as is. Needs overall at least 8.5 and validity and fairness passing.
- `fix`: publishable after the listed concrete changes (give the corrected text in both languages).
- `reject`: an unresolved logical flaw, a weak or arbitrary answer, or a duplicate trick.

A fixed riddle is checked again before publishing. Rejected riddles never reach the app.

## Code checks

Puzzles with numbers or rules (logic, counting, who is telling the truth) also get a script in `editorial/checks/` that computes the answer from the facts and confirms it is the only one. A failed check blocks publication whatever the scores say.

## Publishing

`python scripts/import_pack.py <reviewed.json>` adds riddles that passed to `content/riddles/`, gives them case numbers, and runs the same validation as the build (schema, length, European Portuguese, duplicate tricks, similar questions). Push to `main`; the build adds nikud and narration and publishes.

Reviewer scores are an editorial filter, not proof of quality. The child can still flag a riddle in the app ("the answer makes no sense"); it then leaves normal play on that tablet.
