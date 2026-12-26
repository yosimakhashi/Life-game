// PSC Meter content: the starting topic list (Kerala PSC LD Clerk), and what the
// app knows about each subject: roughly how long it takes and how to study it.

// First match wins, so put narrower subjects before broader ones.
const SUBJECTS = [
  { id: "renaissance", re: /renaissance|reformer|social reform/i, hrs: 8, tips: [
    "Make one card per reformer: birthplace, organisation, newspaper or book, and one famous line. Most questions are one of those four.",
    "Group them by movement: Vaikom, Guruvayur, Channar revolt. A story sticks better than a list of names.",
    "Drill the matching pairs both ways: organisation to founder, then founder to organisation." ] },
  { id: "constitution", re: /constitution|article|amendment|fundamental right|polity|parliament/i, hrs: 12, tips: [
    "Learn the Parts first, then hang the articles on them. Fundamental Rights is Part III, Articles 12 to 35.",
    "Write the 12 schedules from memory each morning until you get all of them right three days running.",
    "For amendments, learn number, year and one-line change together: 42nd, 1976, 'socialist' and 'secular' added to the Preamble." ] },
  { id: "governance", re: /governance|panchayat|administration/i, hrs: 5, tips: [
    "Draw the three tiers, grama, block and district, and write who heads each one.",
    "Pair the 73rd Amendment with panchayats and the 74th with municipalities. They get swapped on purpose in the options.",
    "List the state commissions and who appoints each head." ] },
  { id: "geography", re: /geograph|river|district|peak|lake|climate|soil/i, hrs: 8, tips: [
    "Study with a blank map. Mark rivers, dams and passes by hand, then check. Reading a list won't hold.",
    "Learn superlatives as a set: longest, largest, highest, smallest. That's where the easy marks are.",
    "For Kerala, separate the 3 east-flowing rivers (Kabani, Bhavani, Pambar) from the 41 that flow west." ] },
  { id: "freedom", re: /freedom|national movement|gandhi|congress|independence/i, hrs: 8, tips: [
    "Build one timeline from 1857 to 1947 on a single sheet. Add to it, never start a new one.",
    "For each session or movement, learn place, year and president together.",
    "Cover the years and recall them from the events, then flip it." ] },
  { id: "history", re: /history|chera|travancore|dynasty/i, hrs: 8, tips: [
    "Go in order of time, one ruler per line: what they built, what they changed, what they were called.",
    "Keep Travancore, Kochi and Malabar in three columns so events don't blur together.",
    "Finish each session by telling the period aloud in two minutes, with no notes." ] },
  { id: "current", re: /current affair|news|awards?\b/i, hrs: 10, tips: [
    "Do 20 minutes every day. Current affairs can't be crammed in one night.",
    "Sort notes into people, places, awards, sports and schemes. Questions come in those shapes.",
    "Every Sunday, quiz yourself on the week without looking." ] },
  { id: "economy", re: /econom|five year|plan(s|ning)\b|bank|budget|gst|commerce|account/i, hrs: 6, tips: [
    "Put the Five Year Plans in one table: number, years, main goal. That table is most of the topic.",
    "Say each term in your own words before you learn the official definition.",
    "Learn institutions with their year and headquarters." ] },
  { id: "biology", re: /biolog|physiolog|vitamin|disease|human body|life science/i, hrs: 5, tips: [
    "Use three columns: disease, what causes it, how it spreads. Cover one and recall it from the others.",
    "Learn vitamins as pairs: chemical name with the deficiency disease.",
    "Sketch the organ and label it from memory. A bad drawing still works." ] },
  { id: "health", re: /health/i, hrs: 3, tips: [
    "One line per scheme: name, year, who it helps.",
    "Turn each scheme into a question and answer it aloud the next morning." ] },
  { id: "science", re: /physic|chemis|science/i, hrs: 8, tips: [
    "Stick to school-level ideas: units, metals and ores, acids and bases, light, sound, force.",
    "Learn each unit with what it measures and who it's named after.",
    "Solve previous questions right after each chapter. The same facts come back in new words." ] },
  { id: "computer", re: /computer|cyber|\bit act|internet/i, hrs: 4, tips: [
    "Learn the full forms first: RAM, ROM, HTTP, URL and friends. They're quick marks.",
    "Do the shortcuts on a real keyboard, so your fingers remember them too.",
    "Split it into hardware, software, internet and cyber law. One sitting each." ] },
  { id: "arts", re: /art|literature|sport|cinema|book/i, hrs: 6, tips: [
    "Make pairs: author and book, sport and trophy, art form and district.",
    "Start with Kerala and Jnanpith winners before going wider.",
    "Do 15 pairs a sitting. Shuffle the old ones in with the new." ] },
  { id: "maths", re: /arithmetic|percent|profit|ratio|time and work|average|math|interest/i, hrs: 12, tips: [
    "Don't read maths, solve it. 20 timed questions a day beats two hours of watching.",
    "Learn one type at a time: percentages first, because profit, interest and ratio all lean on it.",
    "Keep an error page. Redo every wrong sum two days later without the solution." ] },
  { id: "mental", re: /mental|reasoning|series|coding|analog|direction/i, hrs: 6, tips: [
    "Write A to Z with its numbers 1 to 26 at the top of the page before you start.",
    "In a series, check the differences first, then the ratios, then alternate terms.",
    "Give each question 45 seconds, then skip. Leaving one is a skill too." ] },
  { id: "malayalam", re: /malayalam|മലയാള/i, hrs: 8, tips: [
    "Start with sandhi and samasam. Learn one rule with three examples, not ten rules at once.",
    "Collect commonly misspelt words and have someone read them out while you write.",
    "Ten idioms or proverbs a day, each used in a sentence of your own." ] },
  { id: "english", re: /english|grammar|vocabular|tense/i, hrs: 5, tips: [
    "Do previous questions first. Study only the rules you got wrong.",
    "Concord, prepositions, tenses and question tags are good places to begin.",
    "Learn phrasal verbs inside sentences, five a day." ] },
  { id: "mock", re: /mock|revision|previous (question|paper)/i, hrs: 6, tips: [
    "Sit it like the real thing: timed, phone in another room, no breaks.",
    "Spend as long reviewing as you did writing. The wrong answers are the lesson.",
    "Rewrite your mistakes list and test yourself on it the next day." ] },
];
const GENERAL = { id: "general", hrs: 5, tips: [
  "Do the previous PSC questions on this topic first. They show you what matters.",
  "Close the book every 25 minutes and write what you remember. The gaps are your next session.",
  "Revise the next day, after three days, and after a week. Ten minutes each is enough." ] };
const subjectOf = name => SUBJECTS.find(s => s.re.test(name)) || GENERAL;

const START_TOPICS = [
  "Kerala Renaissance and reformers",
  "Kerala history: Cheras to state formation",
  "Indian Constitution: articles, amendments, schedules",
  "Kerala geography: districts, rivers, peaks, lakes",
  "Current affairs: last six months",
  "Indian freedom struggle",
  "Indian geography",
  "Kerala governance and Panchayati Raj",
  "Economics and Five Year Plans",
  "Physics and chemistry basics",
  "Computer basics",
  "Arts, literature and sports",
  "Public health programmes",
  "Arithmetic: percentage, profit, ratio, time and work",
  "Mental ability: series, coding, analogies, directions",
  "Malayalam grammar and vocabulary",
  "English grammar",
  "Biology revision",
];
