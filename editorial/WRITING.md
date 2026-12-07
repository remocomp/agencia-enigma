# Writing riddles for Agência Enigma

This is the brief for writing new riddles, by a person or by an AI chat. Paste the whole file into the chat, then ask for a batch (for example "write 20 new riddles, mostly mysteries, ids starting at X100"). The result goes through REVIEW.md before it is imported.

## Who reads them

Or, 9 years old, lives near Lisbon. Reads European Portuguese well. Understands spoken Hebrew but does not read it yet, so he usually LISTENS to the Hebrew. Clever and curious. The riddles may be hard; the words must be easy.

## What a good riddle is

- Short, surprising, and fair. The answer is unexpected but obviously right once heard, and he wants to tell it to a friend.
- Everything needed is in the question. No trivia, no knowledge a 9 year old would not have (unless the question says it).
- One answer. If other answers are also reasonable, the riddle is broken; fix the wording or drop it. Genuinely valid extra answers go in `alts`.
- No jokes with arbitrary answers, no drills, no long calculations.
- No death, injury, weapons, crime violence, illness, romance or scary themes. Mysteries are about missing cakes, broken windows, fake notes, lost treasures.
- No wordplay that only works in one language. Each riddle must work in Portuguese AND Hebrew.
- Watch grammatical gender: in both languages a noun can reveal whether a person is a man or a woman (o cirurgião / a cirurgiã, מנתח / מנתחת). Never write a riddle whose answer depends on hiding someone's gender.
- Changing names, numbers or places does not make a new riddle. Each riddle needs its own trick.

## Language rules

Portuguese: European Portuguese (Portugal) only. Talk to the child as "tu" (consegues, sabes, imagina). Portugal words: comboio, autocarro, camião, telemóvel, frigorífico, gelado, sumo, relva, casa de banho, pequeno-almoço, rapaz/rapariga, miúdo. Never Brazilian forms (você, ônibus, trem, geladeira, garota, "estou fazendo"). Short sentences.

Hebrew: natural spoken Israeli Hebrew for a child, addressed to a boy (אתה, תחשוב, נסה). Write it WITHOUT nikud: the build adds nikud automatically with Dicta's model. Prefer full spelling (כתיב מלא). Use Israeli names in the Hebrew version (Noa, Itai, Yoav, Maya...) and Portuguese names in the Portuguese version (Tiago, Inês, Rui, Leonor...). Translate the idea, not the words; the logic, difficulty and surprise must stay the same, and the Hebrew must not reveal the answer.

Everything is read aloud. Write text that sounds right when spoken: no lists, no symbols that a voice cannot read, numbers as a child would say them. For picture puzzles, the question says "na imagem" / "בתמונה" and the picture shows the details.

## Fields (one JSON object per riddle)

```json
{
  "id": "M31-wet-umbrella",
  "cat": "mystery",
  "mech": "contradiction",
  "level": 3,
  "sticker": "☂️",
  "family": "dry-clothes-in-rain",
  "source": "original",
  "title": {"pt": "…", "he": "…"},
  "q": {"pt": "…", "he": "…"},
  "hints": [{"pt": "…", "he": "…"}, {"pt": "…", "he": "…"}],
  "answer": {"pt": "…", "he": "…"},
  "why": {"pt": "…", "he": "…"},
  "alts": [],
  "visual": null
}
```

- `id`: seed id plus a short English slug, unique.
- `cat`: lateral, mystery, logic, detail or visual.
- `mech`: the thinking trick. One of: false-assumption, hidden-meaning, contradiction, both-true, simple-explanation, use-given-info, unusual-perspective, worst-case, intervals, relationships, overlapping-categories, intuition-trap, reversal, systematic-search, pattern, careful-reading, physical-reasoning, slip-of-tongue, illusion, paradox.
- `level`: 1 (a few seconds) to 5 (several minutes of thinking, for a clever 9 year old).
- `sticker`: ONE emoji for the album sticker. It must not give away the answer (no 🦲 for the bald man).
- `family`: a short slug naming the core trick, so duplicates can be caught (two riddles with the same trick share a family and only one survives).
- `source`: "original" or "traditional, adapted" (well known folk riddles, written in our own words).
- `title`: 2 to 5 words, intriguing, never the answer.
- `q`: the riddle, at most 60 words in Portuguese. Ends with the question.
- `hints[0]`: a gentle nudge toward the trick (what to doubt or look at). `hints[1]`: a stronger clue that still leaves the last step to the child. At most 20 words each. Neither may add information that the question is missing, and neither may contain the answer.
- `answer`: the direct answer, one short sentence.
- `why`: why it works, at most 60 words: the wrong assumption most people make and the reason the answer is right. Friendly, not a lecture.
- `alts`: other answers that are also correct, written like `answer`. Usually empty.
- `visual`: for picture puzzles only, `{"t": "<template id>"}`; templates available are listed in seeds.md. Optional `"answerVisual": {"t": "<template id>"}` for a picture shown with the answer.

Output: a JSON array of these objects, nothing else.
