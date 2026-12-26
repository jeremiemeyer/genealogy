---
name: archive-agent-prompt
description: Write a prompt for a browser agent (such as Claude in Chrome) that must search or download images on an archive website, and handle what it brings back. Use for every prompt of this kind, and whenever something is learned about a site.
---

# Prompt for an agent on an archive site

The browser agent sees neither this folder nor the conversation. Everything it must know is in the prompt.

## Before writing

1. Read the card of the site in `sites/`. No card: say so in the prompt, and ask the agent to note how the site works.
2. Make sure nobody else is working on that site. **One agent per site at a time.**
3. For pages already read but only held as small images, write nothing by hand: `python3 -I tools/images/missing.py --prompts`. It adds the card and the image rule by itself.

## What the prompt holds, in this order

1. The aim, in one sentence, and what is already known, with exact links. Only what the search needs: the prompt leaves this computer.
2. The part "To copy into the prompt" of the site's card, word for word.
3. `images-rule.md`, word for word.
4. For a search: never guess a word, note the empty searches, point out namesakes, don't conclude.
5. The last question: "What did you learn about how this site works? Buttons, sizes obtained, blocks."

Write it in `tree/requests/`, and put it on the clipboard for the person.

## When it comes back

1. `python3 -I tools/images/missing.py --receive <folder>` files the expected images; `tools/images/file-image.py` files a single one. Work on a copy: don't empty the Downloads folder.
2. Look at each image: is it the right page, readable, the best version? Then the marks (skill `add-record`).
3. **Update the site's card**: dated, what was seen, and what is only supposed. No name from the tree.

## A new card

`sites/<address of the site>.md`: what the site covers, a section "To copy into the prompt" when a browser agent can work there, and a dated section "What we saw".
