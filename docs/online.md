# Putting a tree online

`pnpm tree:deploy` builds the tree on your computer and sends the result to [Vercel](https://vercel.com). Neither the data nor the images go through GitHub.

1. `npm install --global vercel`
2. In `tree/deploy.env`, if you want to choose: `VERCEL_PROJECT=our-tree`. The other settings are at the top of `app/deploy.sh`.
3. `pnpm tree:deploy`. The first time, it signs you in and creates the project. The site answers "Closed" until it has a password.
4. `./app/set-password.sh`, then `pnpm tree:deploy` again.
5. Put the address in `tree/deploy.env`, as `SITE_URL=https://…`: each deployment then checks that nothing comes out without the password.

## What others see

Someone who has the password sees the tree, the records, the sources, and what is in doubt. These stay on your computer: the tasks, what is left to find about each person (`missing`), how a doubt will be settled, the stories told in the family (facts of type `note` that rest only on a testimony), and what is not known about a life.

**Living people are shown like the others.** Put in `private.words` (`tree.json`) the names that must not appear: sources and notes that name them are removed, and the build stops if one is left somewhere. If the name is a person of the tree itself, the build stops too: decide whether they belong there.

Check the licence of each archive before sharing its images, even behind a password.
