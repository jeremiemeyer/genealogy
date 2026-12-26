/** The English dictionary is the reference: fr.ts must have exactly the same keys. */
export const en = {
  family: (lastName: string) => `${lastName} family`,
  language: "Language",

  viewsLabel: "Views",
  views: {
    tree: "Tree",
    documents: "Documents",
    timeline: "Timeline",
    places: "Places",
    stats: "Stats",
    todo: "To do",
  },

  empty: {
    documents: "No document yet. Each record read will be here, with its image.",
    timeline: "No dated event yet. Births, marriages and deaths will be here, in order.",
    todo: "Nothing to do for now. Tasks and doubts will be here.",
  },

  searchLong: "Search a name, a place",
  searchShort: "Search",
  searchLabel: "Search a name or a place",
  clearSearch: "Clear search",
  noResult: "Nothing under this name in the tree.",
  people: "People",

  zoom: "Zoom",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  recenter: "Recenter",
  legend: "Legend",
  shape: { label: "Shape of the tree", fan: "Half disc", circle: "Whole disc" },

  options: {
    title: "Display",
    open: "Display and legend",
    close: "Close",
    onlineTreesHint: "The branches taken from online trees, with no record seen.",
    proofHint: "Colours each link by the evidence gathered.",
    proofShown: "evidence shown",
    onlineTreesHidden: "online trees hidden",
  },

  links: {
    record: { short: "Original record seen", long: "Original record seen" },
    familyBook: { short: "Family record book", long: "Family record book" },
    stated: { short: "Family memory, document to be found", long: "Family memory, document to be found" },
    onlineTree: { short: "Online tree, not proven", long: "Online tree, not proven" },
  },

  fanLabel: "Fan chart of the tree. Arrow keys go from one person to another, plus and minus zoom.",
  toBeFound: "to be found",
  datesToBeFound: "dates to be found",
  /** `generation` is 1 for parents, 2 for grandparents… */
  kinship: (generation: number, female: boolean, maternal: boolean) => {
    if (generation === 0) {
      return "Starting point"
    }
    if (generation === 1) {
      return female ? "Mother" : "Father"
    }
    return `${maternal ? "Maternal" : "Paternal"} ${"great-".repeat(generation - 2)}${female ? "grandmother" : "grandfather"}`
  },

  closeSheet: "Close the sheet",
  showInTree: "Show in tree",
  putInCenter: "Put in the center",
  backTo: (name: string) => `Back to ${name}`,
  onlineTrees: "Online trees",
  onlineTreeWarning:
    "Handle with care: this link comes from an online tree. The person matches, but no record has been seen.",
  tabs: { facts: "Facts", link: "Link", life: "Life", family: "Family", missing: "To find" },
  doubts: { title: "To check", check: "How to check" },
  otherFacts: "Other facts",
  lifeEvents: "Life events",
  documentCount: (n: number) => (n === 1 ? "1 document" : `${n} documents`),
  peopleAndEvents: "People & events",
  personCount: { one: "{n} person", other: "{n} people" },

  proof: {
    toggle: "Evidence",
    legend: "Evidence gathered for each link",
    title: "Evidence for this link",
    outOf: (score: number, max: number) => `evidence: ${score} out of ${max}`,
    points: (n: number) => (n < 0 ? `−${-n}` : `+${n}`),
    met: "Met",
    missing: "Missing",
    notCounted: "Seen, but it does not count without a written source",
    open: "Open",
    none: "None",
    written: "Written source",
    notWritten: "Not a written source",
    method: (version: number, date: string) => `Scoring method, version ${version} · ${date}`,
    weakest: "Weakest link of this branch",
    isWeakest: "This link is the weakest of its branch.",
  },

  viewer: {
    marks: "Marks on the image",
    read: "Written",
    page: (n: number, total: number) => `Page ${n} / ${total}`,
    previousPage: "Previous page",
    nextPage: "Next page",
    information: "Information",
    previous: "Previous document",
    next: "Next document",
    transcript: "Transcription",
    source: "Source",
    people: "Linked people",
  },
  number: "no.",
  alsoAncestor: (kin: string, name: string) =>
    `Also ${kin.toLowerCase()} through ${name}. The same person stands in several places of the tree.`,
  fatherOf: (name: string) => `Father of ${name}`,
  motherOf: (name: string) => `Mother of ${name}`,
  whatWeKnow: "What we know",
  nothingElse: "Their name and this family link, nothing else for now.",
  leftToFind: "What is left to find",
  source: "Source:",
  parents: "Parents",
  fatherToBeFound: "Father: to be found",
  motherToBeFound: "Mother: to be found",
  fatherOutOfScope: "Father: outside the scope of the research",
  motherOutOfScope: "Mother: outside the scope of the research",
  childInTree: "Child in the tree",
  siblings: "Brothers and sisters",
  otherChildren: "Other children",
  born: (day: string) => `born or baptised ${day}`,
  died: (day: string) => `died ${day}`,
  bornF: (day: string) => `born or baptised ${day}`,
  diedF: (day: string) => `died ${day}`,
  life: {
    proven: "Their story",
    provenDetail: "From the records. The dates are under “Facts”",
    times: "Their time",
    timesDetail: "True for the time, not proven for this person",
    unknown: "Not known",
    toFind: "Still to find",
  },
  pending: {
    short: "Branch to be confirmed",
    legend: "Pale: depends on a link to be confirmed",
    link: (parent: string, child: string) =>
      `Branch to be confirmed: the link between ${child} and ${parent} is not proven yet.`,
    awaits: "What would settle it:",
  },

  eventCount: { one: "{n} event", other: "{n} events" },
  whatHappenedThere: "What happened there",
  seeOnMap: "See on the map",

  stats: {
    people: "people in the tree",
    generations: (name: string) => `generations before ${name}`,
    documents: "documents with an image",
    events: "dated events",
    places: "places",
    lastNames: "family names",
    solidity: "What is established",
    solidityText:
      "A proof only holds if every link below it is proven too. A record found far up does not confirm the branch that leads to it.",
    levels: {
      proven: {
        name: "Established",
        text: "No link is waiting, from the starting point to the person: record read, family book, or known first-hand in the family.",
      },
      pending: { name: "Waiting", text: "The person’s own link has its source, but a proof is missing on the way." },
      onlineTree: { name: "Online tree", text: "The link comes from an online tree, no record seen." },
    },
    byGeneration: "Generation by generation",
    byGenerationText: "Ancestors found, out of the possible number: it doubles with each generation.",
    generation: (g: number) => ["Parents", "Grandparents", "Great-grandparents"][g - 1] ?? `Generation ${g}`,
    branches: "The four branches",
    records: "Landmarks",
    oldest: "Earliest birth",
    longest: "Longest life",
    average: "Average age at death",
    years: (n: number) => `${n} years`,
    averageNote: (n: number) =>
      `Over the ${n} people whose birth and death are known, to within a year. They all had children: those who died young are not here.`,
    topLastNames: "Family names",
    topMen: "Men’s given names",
    topWomen: "Women’s given names",
    topPlaces: "Places with the most events",
    givenNote: "Every given name counts, as written: Marie and Maria are separate.",
  },

  mapLabel: "Map of the places",
  legendEvents: "Place of one or more events",
  mentionedPlace: "Mentioned place",
  legendMentioned: "Mentioned place, no event in the timeline",
  legendGroup: "Nearby places, click to zoom in",
  withoutCoordinates: (names: string) => `No coordinates, missing from the map: ${names}`,
  zoomOn: (names: string) => `Zoom in on ${names}`,
  noBasemap: "Basemap unavailable. The places keep their true position.",
  noMap: "This browser can’t display the map. Here are the places as a list.",

  noImage: "No image yet",
  imageNotFound: "Image not found",
  loading: "Loading…",
  enlarge: "Enlarge:",
  closeImage: "Close the image",
  seeOnArchiveSite: "See on the archive’s website",

  dataErrorTitle: "The database has a problem",
  dataErrorText: "Nothing is shown until this is fixed, so as not to show an incomplete tree.",
}
