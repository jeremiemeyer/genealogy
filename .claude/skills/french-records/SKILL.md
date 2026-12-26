---
name: french-records
description: Which genealogical records exist in France, from when, who keeps them, how to get them, and which sites refuse automated tools. Use for any search of a French birth, marriage, death, census, soldier or parish record, for a letter to a French town hall or archive, and for Alsace-Moselle.
---

# French records

What was learned doing research in France, checked in December 2026. Sites and rules change: correct this file when they do, with the date.

## What exists

| Source                                | Period                          | What it gives                                                                     |
| ------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------- |
| Civil records (_état civil_)          | From late 1792                  | Birth, marriage, death. The marriage record names the four parents                |
| Ten-year tables (_tables décennales_) | From 1793 or 1802               | Index by town, ten years at a time. **Start here**                                |
| Parish registers                      | Before 1793                     | Baptism, marriage, burial                                                         |
| Notaries                              | Before and after the Revolution | Marriage contracts, inheritances: what is left when the parish registers are lost |
| Family book (_livret de famille_)     | From the late 19th century      | The couple and their children                                                     |
| Censuses                              | 1836 to 1936, every five years  | Households, ages, trades. Ages are often wrong                                    |
| Military registers                    | From about 1867                 | Height, trade, addresses, campaigns                                               |
| Insee file of deaths                  | Deaths since 1970               | Exact dates and places of birth and death. No parents, no spouse                  |

- **Marginal notes** in birth records: marriage (from 1897), death (from 1945). The best way to fix an identity.
- **Months in old records**: 7bre is September, 8bre October, 9bre November, Xbre December. Not the 7th, 8th, 9th and 10th months. _Jier_ is January.

## Who has them, and who can search

| Where                                  | What                                                    | Who does it                                                                            |
| -------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Town hall                              | Full copies of records less than 75 years old           | The agent writes the letter, the person sends it                                       |
| Archives of the department or the city | Images of the original records, free                    | The person opens and downloads, the agent reads. Some sites let an agent in: see below |
| Insee file, through matchID            | Deaths since 1970                                       | The agent, one request per second at most                                              |
| FranceArchives                         | Automatic index of many censuses, 1836-1936             | In an ordinary Chrome. Its card is in `archive-agent-prompt/sites`                     |
| Mémoire des hommes                     | The dead and the soldiers of the wars, regiment diaries | Not tested yet                                                                         |
| Geneanet                               | Members' trees and documents: leads                     | The person, for the trees: they ask for a check against robots                         |
| Filae                                  | National index of civil records, paid                   | The person: its terms forbid robots                                                    |
| FamilySearch                           | Films and indexes, strong outside France, free account  | The person: automatic extraction is forbidden                                          |

## Records less than 75 years old

They are not online. A descendant asks the town hall for the full copy (_copie intégrale_), free of charge, with proof of the family link. A death record is open to anyone.

Letter to a town hall or an archive: **one question per letter**, with what you already checked. Say who you are to the person (_arrière-petite-fille_), give names, date and place as exactly as you know them, and ask for the _copie intégrale avec mentions marginales_.

## Deaths since 1970

`https://deces.matchid.io/deces/api/v1/search?lastName=…&firstName=…&birthCity=…&size=20`. It is an outside service: send as little as possible. The full file can also be downloaded from data.gouv.fr and searched on your computer, which sends nothing.

It gives the exact date and place of a death; then ask that town hall for the death record, which often names the parents and the spouse.

## Soldiers

1. The military register of the man (_registre matricule_), at the archives of the department where he turned 20.
2. Dead in the war: his card _Mort pour la France_, on Mémoire des hommes.
3. Then the war diary of his regiment (_journal des marches et opérations_), **only for the dates when his register places him there**. What the regiment lived through goes in "times" of his life, never in "proven".

## Which sites let an agent in

One automatic visit each, on 23 December 2026. **A refusal is an answer: never work around it.** The person opens the page, or you write to the archive to ask for permission.

- **Check against robots, or scripts blocked**: Bas-Rhin, Strasbourg, Moselle, Gironde, Meurthe-et-Moselle, Vosges (registers), FranceArchives.
- **Refused (error 403)**: Belfort, Rhône, Meuse, Doubs, Ille-et-Vilaine.
- **Open to an agent**: Somme (`tools/archives/somme.mjs`). Haut-Rhin, for the search pages.
- **Home page open, registers not tested**: Nord, Paris, Côte-d'Or, Loire-Atlantique, Léonore.
- **Closed for rebuilding**: Pas-de-Calais, digitised archives, no date given.

What is known in detail about a site is in its card, in `archive-agent-prompt/sites`.

## Alsace and Moselle

- **Languages**: Latin (Catholics) or German (Protestants) before the Revolution; then French, with German until about 1810; German from 1871 to 1919 and from 1940 to 1944.
- **Marginal notes only from 1920.** A birth record often doesn't say who the person married: beware of namesakes. The town hall's copy has more notes than the court's.
- **Religion is written** in records from 1876 to 1919: a good way to tell two namesakes apart.
- **No census by name from 1871 to 1918.** Some towns kept household cards (_fichier domiciliaire_) instead, filed by sound.
- **Lost in Bas-Rhin**: the court's copies for the district of Strasbourg, 1793-1869, burned in 1870; no ten-year tables for 1793-1812 in the district of Wissembourg.
- **Jewish families**: names fixed in 1808, in registers that still exist.
- A soldier of 1914-1918 usually served in the German army: look on that side too.
- Names of towns changed in 1918, 1940 and 1944.

## DNA

Genealogical DNA tests are forbidden in France. This method does without.
