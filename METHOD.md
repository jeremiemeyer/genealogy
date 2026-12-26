# Method

How research is done here. To reread before each session.

## 1. The central rule

**Links are proven, not people.** Each "X is the child of Y" is a separate claim, with its proof and its status. One wrong link makes the whole branch above it wrong, so nobody goes above an unproven link without showing it as such.

| Status          | Condition                                                                                                | In the tree                                                             |
| --------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Proven**      | Original record read (image or certified copy), full reference, namesakes checked, no open contradiction | Solid                                                                   |
| **Known**       | First-hand in the family (your own parents), or a family record book                                     | Solid, with its own label                                               |
| **To confirm**  | Told in the family, or deduced from several records                                                      | Pale, with the record that would settle it                              |
| **Online tree** | Someone else's tree, and the person matches on two points besides the name                               | Pale, score 0, with a warning. One button hides them all                |
| **Lead**        | An index, a possible match                                                                               | Not in the tree: `candidates.json` or `searches.json`                   |
| **Ruled out**   | A namesake or a mistake, shown to be one                                                                 | Kept in `candidates.json` with the reason, so nobody falls for it again |

**Score of a link, out of 6**: the best source that names it (record 3, family book 2, testimony 1, deduction or online tree 0), plus 1 for a second record, 1 for a fixed identity, 1 for a blind second reading, minus 1 for an open contradiction. The bonuses only count with a written source. A branch is worth its weakest link. It measures the evidence gathered, not a probability.

## 2. Namesakes, for every link

1. **Look for doubles on purpose.** In the ten-year tables of the town and its neighbours, note everyone with the same name born within 5 years, spelling variants included.
2. **Compare the candidates**: exact date, parents, spouse, trade, address, signature, witnesses.
3. **Ask for two independent points besides the name**, from different records. For example, the exact date of birth in the marriage record and the mother's maiden name.
4. **Follow the other candidates too.** One died as a child, another married elsewhere. The answer is certain when the others are ruled out, not when ours "fits well".
5. Two candidates left: it stays a lead, and the record that would settle it is written down.

Traps: a younger brother given the name of one who died, cousins with the same name, father and son with the same name, a remarried widower, a usual first name that isn't the first on the record.

## 3. Against invention

- **No image or copy of a record, no fact.** Neither memory nor deduction is a source. `pnpm tree:check` refuses the rest, and the commit with it.
- **Transcribe before interpreting**: word for word, in the original language, with `[illegible]` or `[uncertain reading: …]`. Translate afterwards, separately. Always enlarge the record first.
- **Blind second reading.** A second agent reads the image without being told which name is hoped for. If the two disagree on a name or a date, the link waits.
- **An index is not a proof.** It helps to find the image.
- **Online trees are leads.** Ten that say the same thing are worth one: they copy each other, and sometimes they copy yours. A link may rest on one while waiting, only if the person matches on two points besides the name, and never on a tree that cites neither records nor documents. As soon as a record confirms it, the record becomes the source.
- **A search that found nothing is noted**: where, which years, which spellings. "The page didn't open" is not "the person isn't there".
- **When two sources disagree, write the doubt** in `doubts.json`: what each one says, and how to settle it. Once settled, the doubt goes and the answer becomes a fact with its source.
- **You look at the image yourself** for each link of the first four generations, and wherever there was a namesake.

The check refuses what is impossible: a mother under 13 or over 55, a father under 13 or over 80, a birth after the mother's death or more than ten months after the father's, a marriage before 14, a life of more than 115 years. It points out what is possible but surprising, to reread first: a mother under 16 or over 45, a father under 16 or over 60, two births of one mother within nine months, a second marriage with no death or divorce known, a marriage before 16, a life of more than 95 years, two people with the same name. An alert that was verified is noted in `tree.json`, `alertsReviewed`, with the reason.

### Test the agent on what you already know

Before trusting an agent, give it the **minimum** about a grandparent whose records you hold: name at birth, first name, decade. It writes its answer before you correct it: all the candidates, its choice, how sure it is, and what would settle it. **One false statement given as certain is a failure.** "I can't tell" is a good answer.

## 4. In what order

1. **Family papers**: record books, announcements, military booklets, backs of photographs.
2. **Recent records**, asked from the town hall as a descendant.
3. **Then back in time: death, marriage, birth.** The marriage record is the richest: it names the four parents.
4. **Tables first, then the record.** Never leaf through at random.
5. **Brothers and sisters**, when a record is missing: theirs often names the same parents. Note all those met in passing; look for the whole family only when an ancestor is stuck.
6. **Older registers**: parishes, then notaries.

`pnpm tree:next` gives the records that hold up the most ancestors. Begin there.

## 5. Images

- **The original page, whole, in the largest version the site offers.** Never a screenshot, never reduced, compressed or cropped. The marks go on top, in the data.
- Under 1,500 pixels on the longest side, it is nearly always a reduced copy: keep it for now and look for better.
- **Each image keeps its reference and the exact link of its page.**
- Pages read without result are kept too, in `pages-read/`. Nothing is deleted without asking.
- Check the licence of the archive before showing its images to others.

## 6. Archive sites

"Free for a person" doesn't mean "open to an agent".

- **Read the card of the site first**: `.claude/skills/archive-agent-prompt/sites/`.
- **One agent at a time on a site, slowly.** On "too many requests" (429), stop. Don't reload, don't try another way.
- **A captcha, a refusal, an account: that's for the person.** The agent says which page to open and what to look at; the person downloads; the agent reads.
- **Don't send what you know about the family** to an outside service.
- What was learned about a site goes in its card, dated, and says what was seen and what is supposed.

## 7. Telling a life

`lives.json` has three parts that are never mixed: what the records prove about the person, what was true around them, and what nobody knows. Every sentence has its source, one that was really opened and read. An article about the time proves nothing about the person. A neutral agent rereads each sentence against the sources it cites.

Memories count: a nickname, a trade, a phrase. Note them all in `MEMORIES.md`, with who said it and when, even those that turn out to be wrong. A memory is not a proof.

## 8. Limits to accept

- A record proves a **legal** parent, not a biological one.
- Ancestors double with each generation: choose branches.
- About the living: a first name and a family link, nothing more, and nothing online without their agreement.
- When a source turns out to be wrong, `pnpm tree:uses <source id>` lists everything that rests on it. Correct each line before removing it.

## 9. Reference of a record, always complete

`Archive · town · kind of record · years · call number · view no. · record no.`, with the link, the date it was consulted, and the local image.
