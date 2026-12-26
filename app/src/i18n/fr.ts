import type { Dictionary } from "."

export const fr: Dictionary = {
  family: lastName => `Famille ${lastName}`,
  language: "Langue",

  viewsLabel: "Vues",
  views: { tree: "Arbre", documents: "Documents", timeline: "Frise", places: "Lieux", stats: "Stats", todo: "À faire" },

  empty: {
    documents: "Pas encore de document. Chaque acte lu sera ici, avec son image.",
    timeline: "Pas encore d’événement daté. Les naissances, mariages et décès seront ici, dans l’ordre.",
    todo: "Rien à faire pour l’instant. Les tâches et les doutes seront ici.",
  },

  searchLong: "Chercher un nom, un lieu",
  searchShort: "Chercher",
  searchLabel: "Chercher un nom ou un lieu",
  clearSearch: "Effacer la recherche",
  noResult: "Rien à ce nom dans l’arbre.",
  people: "Personnes",

  zoom: "Zoom",
  zoomIn: "Agrandir",
  zoomOut: "Réduire",
  recenter: "Recentrer",
  legend: "Légende",
  shape: { label: "Forme de l’arbre", fan: "Demi-disque", circle: "Disque entier" },

  options: {
    title: "Affichage",
    open: "Affichage et légende",
    close: "Fermer",
    onlineTreesHint: "Les branches reprises d’arbres en ligne, sans acte vu.",
    proofHint: "Colore chaque lien selon les preuves réunies.",
    proofShown: "preuves affichées",
    onlineTreesHidden: "arbres en ligne masqués",
  },

  links: {
    record: { short: "Acte original vu", long: "Acte original vu" },
    familyBook: { short: "Livret de famille", long: "Livret de famille" },
    stated: { short: "Souvenir familial, document à trouver", long: "Souvenir familial, document à trouver" },
    onlineTree: { short: "Arbre en ligne, non prouvé", long: "Arbre en ligne, non prouvé" },
  },

  fanLabel: "Arbre en éventail. Les flèches passent d’une personne à l’autre, plus et moins zooment.",
  toBeFound: "à trouver",
  datesToBeFound: "dates à trouver",
  kinship: (generation, female, maternal) => {
    if (generation === 0) {
      return "Point de départ"
    }
    if (generation === 1) {
      return female ? "Mère" : "Père"
    }
    const base = "arrière-".repeat(generation - 2) + (female ? "grand-mère" : "grand-père")
    return `${base[0]!.toUpperCase()}${base.slice(1)} ${maternal ? "maternel" : "paternel"}${female ? "le" : ""}`
  },

  closeSheet: "Fermer la fiche",
  showInTree: "Voir dans l’arbre",
  putInCenter: "Mettre au centre",
  backTo: name => `Retour à ${name}`,
  onlineTrees: "Arbres en ligne",
  onlineTreeWarning:
    "À prendre avec des pincettes : ce lien vient d’un arbre en ligne. La personne correspond, mais aucun acte n’a été vu.",
  tabs: { facts: "Faits", link: "Lien", life: "Sa vie", family: "Famille", missing: "À trouver" },
  otherFacts: "Autres faits",
  doubts: { title: "À vérifier", check: "Comment vérifier" },
  lifeEvents: "Événements de sa vie",
  documentCount: n => (n === 1 ? "1 document" : `${n} documents`),
  peopleAndEvents: "Personnes et événements",
  personCount: { one: "{n} personne", other: "{n} personnes" },

  proof: {
    toggle: "Preuves",
    legend: "Preuves réunies pour chaque lien",
    title: "Preuves de ce lien",
    outOf: (score, max) => `preuves : ${score} sur ${max}`,
    points: n => (n < 0 ? `−${-n}` : `+${n}`),
    met: "Rempli",
    missing: "Manque",
    notCounted: "Constaté, mais ne compte pas sans source écrite",
    open: "Ouverte",
    none: "Aucune",
    written: "Source écrite",
    notWritten: "Pas une source écrite",
    method: (version, date) => `Barème, version ${version} · ${date}`,
    weakest: "Lien le plus faible de cette branche",
    isWeakest: "Ce lien est le plus faible de sa branche.",
  },

  viewer: {
    marks: "Repères sur l’image",
    read: "Écrit",
    page: (n: number, total: number) => `Page ${n} / ${total}`,
    previousPage: "Page précédente",
    nextPage: "Page suivante",
    information: "Informations",
    previous: "Document précédent",
    next: "Document suivant",
    transcript: "Transcription",
    source: "Source",
    people: "Personnes liées",
  },
  number: "n°",
  alsoAncestor: (kin, name) =>
    `Aussi ${kin.toLowerCase()} par ${name}. La même personne est à plusieurs endroits de l’arbre.`,
  fatherOf: name => `Père de ${name}`,
  motherOf: name => `Mère de ${name}`,
  whatWeKnow: "Ce qu’on sait",
  nothingElse: "Son nom et ce lien de parenté, rien d’autre pour l’instant.",
  leftToFind: "Ce qu’il reste à trouver",
  source: "Source :",
  parents: "Parents",
  fatherToBeFound: "Père : à trouver",
  motherToBeFound: "Mère : à trouver",
  fatherOutOfScope: "Père : hors du périmètre de recherche",
  motherOutOfScope: "Mère : hors du périmètre de recherche",
  childInTree: "Enfant dans l’arbre",
  siblings: "Frères et sœurs",
  otherChildren: "Autres enfants",
  born: day => `né ou baptisé le ${day}`,
  died: day => `mort le ${day}`,
  bornF: day => `née ou baptisée le ${day}`,
  diedF: day => `morte le ${day}`,
  life: {
    proven: "Son histoire",
    provenDetail: "D’après ses actes. Les dates sont dans « Faits »",
    times: "Son époque",
    timesDetail: "Vrai pour l’époque, pas prouvé pour cette personne",
    unknown: "On ne sait pas",
    toFind: "À trouver",
  },
  pending: {
    short: "Branche à confirmer",
    legend: "En pâle : dépend d’un lien à confirmer",
    link: (parent, child) => `Branche à confirmer : le lien entre ${child} et ${parent} n’est pas encore prouvé.`,
    awaits: "Ce qui trancherait :",
  },

  eventCount: { one: "{n} événement", other: "{n} événements" },
  whatHappenedThere: "Ce qui s’y est passé",
  seeOnMap: "Voir sur la carte",

  stats: {
    people: "personnes dans l’arbre",
    generations: name => `générations avant ${name}`,
    documents: "documents avec image",
    events: "événements datés",
    places: "lieux",
    lastNames: "noms de famille",
    solidity: "Ce qui est établi",
    solidityText:
      "Une preuve ne vaut que si tous les liens en dessous sont prouvés aussi. Un acte trouvé très haut ne confirme donc pas la branche qui y mène.",
    levels: {
      proven: {
        name: "Établis",
        text: "Aucun lien n’est en attente, du point de départ jusqu’à la personne : acte lu, livret de famille, ou parenté connue directement dans la famille.",
      },
      pending: {
        name: "En attente",
        text: "Le lien de la personne a sa source, mais il manque une preuve sur le chemin.",
      },
      onlineTree: { name: "Arbre en ligne", text: "Son lien vient d’un arbre en ligne, sans acte vu." },
    },
    byGeneration: "Génération par génération",
    byGenerationText: "Les ancêtres trouvés, sur le nombre possible : il double à chaque génération.",
    generation: g => ["Parents", "Grands-parents", "Arrière-grands-parents"][g - 1] ?? `Génération ${g}`,
    branches: "Les quatre branches",
    records: "Repères",
    oldest: "Naissance la plus ancienne",
    longest: "Vie la plus longue",
    average: "Âge moyen à la mort",
    years: n => `${n} ans`,
    averageNote: n =>
      `Sur les ${n} personnes dont on connaît la naissance et la mort, à un an près. Tous ont eu des enfants : ceux qui sont morts jeunes n’y sont pas.`,
    topLastNames: "Noms de famille",
    topMen: "Prénoms des hommes",
    topWomen: "Prénoms des femmes",
    topPlaces: "Lieux avec le plus d’événements",
    givenNote: "Tous les prénoms comptent, comme ils sont écrits : Marie et Maria sont séparées.",
  },

  mapLabel: "Carte des lieux",
  legendEvents: "Lieu d’un ou plusieurs événements",
  mentionedPlace: "Lieu cité",
  legendMentioned: "Lieu cité, sans événement dans la frise",
  legendGroup: "Lieux voisins, un clic zoome dessus",
  withoutCoordinates: names => `Sans coordonnées, absent de la carte : ${names}`,
  zoomOn: names => `Zoomer sur ${names}`,
  noBasemap: "Fond de carte indisponible. Les lieux gardent leur vraie position.",
  noMap: "Ce navigateur ne peut pas afficher la carte. Voici les lieux en liste.",

  noImage: "Pas encore d’image",
  imageNotFound: "Image introuvable",
  loading: "Chargement…",
  enlarge: "Agrandir :",
  closeImage: "Fermer l’image",
  seeOnArchiveSite: "Voir sur le site des archives",

  dataErrorTitle: "La base de données a un problème",
  dataErrorText: "Rien n’est affiché tant que ce n’est pas corrigé, pour ne pas montrer un arbre incomplet.",
}
