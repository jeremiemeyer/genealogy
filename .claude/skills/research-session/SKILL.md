---
name: research-session
description: Do genealogical research on the user's tree, from choosing what to look for to the hand-off. Use when asked to continue the tree, find someone's parents, look for a record, or resume research.
---

# Research session

## Before

1. Read `METHOD.md` and `tree/HANDOFF.md`. `git -C tree status` must be clean: if not, find out why before anything else.
2. `pnpm tree:check`. A tree that fails is repaired first.
3. `pnpm tree:next`, and choose. The record that holds up the most ancestors comes first, unless it depends on someone else (a letter sent, a closed site).
4. **Look in `tree/database/searches.json` for what was already tried.** Don't do an empty search twice.

Say what you are looking for, where, and what would count as finding it.

## During

- In France, read the skill `french-records`. Read the card of the archive site before opening it. One agent at a time on a site. A 429, a captcha or a refusal: stop there, and go on with something else.
- Tables first, then the record. When the register holds several towns or years, look at a few pages far apart to find your way (`tools/images/contact-sheet.py`).
- A page downloaded goes in `tree/pages-read/<register>/vNNN.jpg`, original size, even without result.
- **Found something?** Skill `add-record`. Not before the namesakes are checked (METHOD, 2).
- **Found nothing?** A card in `searches.json`: the register, the years, the views read **and the views skipped**, the spellings tried, and what it does or doesn't prove.
- **Two sources disagree?** `doubts.json`, at once.
- **Something only the person can do** (a letter, a captcha, a question to an aunt)? Prepare it entirely, in `tree/requests/`, with a task in state `todo`.

If you use other agents: give each one a single question, the rules of METHOD sections 2 and 3, its own folder to write in, and no right to change the tree. Check yourself what they report before it goes in, down to the coordinates of the marks.

## After

1. `pnpm tree:check`, then commit in `tree/` with what was established: `add marriage 1896 Valbrune x Brisemond`.
2. What was learned about a site goes in its card here, dated, without any name from the tree.
3. Rewrite `tree/HANDOFF.md`, one page: where things stand, what is not settled, **the next precise step** (register, view, what to read). A new agent must be able to go on from it without this conversation.
4. Tell the person, in this order: what was found, what wasn't, what was wrong before and is now corrected, and what they have to do. No new ancestor is an honest result: say it plainly.
