// Per-game tournament pages (/tournaments/[slug]). Copy sticks to how each game's tournaments are
// generally played and what Hash actually does; keywords come from Google India autocomplete.

const JOIN_STEPS = (game) => [
  { title: `Find a ${game} tournament`, body: "Open one on the tournaments page or in the Hash app. Each shows its host, date, entry and prizes." },
  { title: "Enter", body: "Log in and enter solo, or add your team and share the invite link. Free and paid entries are marked clearly." },
  { title: "Get ready", body: "Your passes, matches and room details appear on the tournament page. Only your team sees the room password." },
  { title: "Play", body: "Results go public after the matches. The host pays the prizes straight to the winners." },
];

export const TOURNAMENT_GAMES = [
  {
    slug: "bgmi",
    name: "BGMI",
    full: "Battlegrounds Mobile India",
    title: "BGMI Tournament App: Join BGMI Tournaments",
    description:
      "Join BGMI tournaments on Hash: free and paid entry, squad entry, custom room ID and password for your team, points table and results.",
    keywords: ["BGMI tournament", "BGMI tournament app", "BGMI tournament registration", "BGMI custom room", "BGMI tournament free entry", "BGMI tournament today", "BGMI points table"],
    lines: ["BGMI", "tournaments."],
    intro:
      "BGMI tournaments for squads, duos and solo players, run by verified hosts and gaming cafes. Enter online, get the custom room ID and password before match time, and follow the points table after every match.",
    format: [
      "Most BGMI tournaments are squad events: four players per team, often with a substitute allowed.",
      "Matches are played in custom rooms across maps such as Erangel, Miramar and Sanhok.",
      "Teams score placement points for where they finish plus finish points for eliminations, and the totals across matches make the points table.",
      "Bigger events run qualifiers before a final; smaller ones finish in a single day.",
    ],
    faqs: [
      { q: "How do I join a BGMI tournament on Hash?", a: "Pick a BGMI tournament on hashforgamers.com/tournaments or in the Hash app. Log in, enter solo or with your squad, and invite your teammates with a link." },
      { q: "Are there free entry BGMI tournaments?", a: "Yes. Some BGMI tournaments on Hash are free to enter and some have an entry fee. Every tournament shows whether it is free or paid before you register." },
      { q: "Where do I get the BGMI custom room ID and password?", a: "The room ID and password appear on the tournament page before match time. Only teams in that match see them, so your squad does not have to hunt through group chats." },
      { q: "How does the BGMI tournament points table work?", a: "Each match gives placement points for where your team finishes and finish points for eliminations. The points table adds up every match. Always check the scoring rules on the tournament page, because organisers can use their own table." },
      { q: "Is there prize money in BGMI tournaments on Hash?", a: "Some tournaments have prizes. Each one lists them before you enter, and the host pays them straight to the winners. The page of a verified host shows which prizes were paid." },
      { q: "Can I play BGMI tournaments on iPhone?", a: "Yes. BGMI runs on Android and iOS, and you can enter a tournament from any phone browser." },
    ],
  },
  {
    slug: "free-fire",
    name: "Free Fire",
    full: "Free Fire",
    title: "Free Fire Tournament App: Free Entry",
    description:
      "Join Free Fire tournaments on Hash: free and paid entry, squad entry, custom room code for your team, results and rankings after every match.",
    keywords: ["Free Fire tournament", "Free Fire tournament app", "Free Fire tournament registration", "Free Fire custom room", "Free Fire tournament free entry", "Free Fire tournament today"],
    lines: ["Free Fire", "tournaments."],
    intro:
      "Free Fire tournaments for squads and solo players, with entry, custom room details, results and rankings all in one place.",
    format: [
      "Battle royale tournaments usually have squads of four dropping into custom rooms, with placement and elimination points added across matches.",
      "Clash Squad tournaments are shorter 4v4 rounds, often run as brackets.",
      "Many events run several matches in a day and rank teams on one overall leaderboard.",
    ],
    faqs: [
      { q: "How do I join a Free Fire tournament on Hash?", a: "Pick a Free Fire tournament on hashforgamers.com/tournaments or in the Hash app. Log in, enter solo or invite your squad with a link." },
      { q: "Are there free entry Free Fire tournaments?", a: "Yes. Some Free Fire tournaments on Hash are free and some have an entry fee. It is shown clearly on every tournament before you register." },
      { q: "Where do I get the Free Fire custom room code?", a: "The custom room ID and password appear on the tournament page before match time, only for the teams in that match." },
      { q: "When are Free Fire tournaments held?", a: "New tournaments are added every week. The tournaments page on Hash shows what is open now, with dates." },
      { q: "How are Free Fire tournament winners decided?", a: "The host enters the results after each match and the points table updates. The rules on the tournament page explain the scoring, and the host pays any prizes straight to the winners." },
    ],
  },
  {
    slug: "valorant",
    name: "Valorant",
    full: "Valorant",
    title: "Valorant Tournaments in India",
    description:
      "Join Valorant tournaments in India on Hash: 5v5 team entry, free and paid entry, schedules, brackets and results, plus PCs to book at gaming cafes.",
    keywords: ["Valorant tournament India", "Valorant tournament", "Valorant tournament registration", "Valorant tournament free entry", "Valorant tournament near me", "upcoming Valorant tournament India"],
    lines: ["Valorant", "tournaments."],
    intro:
      "5v5 Valorant tournaments for Indian teams. Enter your five, follow the schedule and bracket online, and book a gaming PC at a cafe near you if you need one.",
    format: [
      "Valorant is a 5v5 tactical shooter on PC; tournament teams are five players, often with a substitute.",
      "Matches are played in custom games, usually first to 13 rounds, as best-of-one or best-of-three series.",
      "Most events run as single or double elimination brackets, with group stages for larger tournaments.",
    ],
    faqs: [
      { q: "How do I register for a Valorant tournament in India?", a: "Pick a Valorant tournament on hashforgamers.com/tournaments or in the Hash app. Log in, enter your team and invite your teammates with a link." },
      { q: "Are there free entry Valorant tournaments?", a: "Yes. Some Valorant tournaments on Hash are free and some have an entry fee. It is marked on every tournament before you register." },
      { q: "Is there a Valorant tournament near me?", a: "Online Valorant tournaments can be played from anywhere. Hash also lists gaming cafes near you, so you can book PCs for your whole team and play together." },
      { q: "Where can I see the Valorant tournament schedule?", a: "The schedule and bracket are on the tournament page, and your match details appear there before each game." },
      { q: "What is the prize pool for Valorant tournaments on Hash?", a: "It depends on the tournament. Each one lists its prizes before you enter, and the host pays them straight to the winners." },
    ],
  },
  {
    slug: "ea-fc",
    name: "EA FC",
    full: "EA Sports FC",
    title: "EA FC Tournaments in India",
    description:
      "Play EA FC tournaments in India on Hash: 1v1 football brackets, free and paid entry, schedules and results, plus PS5s to book at gaming cafes near you.",
    keywords: ["EA FC tournament", "EA FC tournament India", "EA FC tournament near me", "EA FC tournament prize money", "EA FC tournament rules", "FIFA tournament India"],
    lines: ["EA FC", "tournaments."],
    intro:
      "1v1 EA FC tournaments with brackets, schedules and results on Hash. Play online or book a PS5 at a gaming cafe near you.",
    format: [
      "EA FC tournaments are usually 1v1, played on PlayStation, Xbox or PC.",
      "Players meet in knockout brackets or groups followed by knockouts, with each tie decided over one or two matches.",
      "Rules set match length, team choice and what happens in a draw, so read them before you register.",
    ],
    faqs: [
      { q: "How do I join an EA FC tournament on Hash?", a: "Pick an EA FC tournament on hashforgamers.com/tournaments or in the Hash app, log in and enter." },
      { q: "Is there an EA FC tournament near me?", a: "Hash lists gaming cafes near you with PS5s and other consoles, and cafes on Hash host tournaments at their venues. The tournaments page shows where each one is played." },
      { q: "Is there prize money in EA FC tournaments?", a: "Some have prizes. Each tournament shows its prizes and entry fee, if any, before you enter, and the host pays the winners directly." },
      { q: "What are the usual EA FC tournament rules?", a: "Most set the match length, allowed teams, controller and console rules and what happens in a draw. The rules on each tournament page have the details." },
      { q: "Can I book a PS5 to play EA FC?", a: "Yes. Book a PS5 or other console at a gaming cafe near you on the Hash app, and your slot is held for you." },
    ],
  },
  {
    slug: "cod-mobile",
    name: "Call of Duty Mobile",
    full: "Call of Duty: Mobile",
    title: "COD Mobile Tournaments: Free Entry",
    description:
      "Join Call of Duty Mobile tournaments on Hash: team entry, free and paid entry, match details, results and rankings.",
    keywords: ["COD Mobile tournament", "COD Mobile tournament free entry", "COD Mobile tournament India", "Call of Duty Mobile tournament", "COD Mobile tournament prize money"],
    lines: ["COD Mobile", "tournaments."],
    intro:
      "Call of Duty Mobile tournaments for teams and squads, with entry, match details, results and rankings in one place.",
    format: [
      "Competitive COD Mobile is mostly played in 5v5 multiplayer modes such as Hardpoint and Search and Destroy.",
      "Battle royale tournaments use squads and score placement and eliminations across matches.",
      "Team events usually run as brackets with best-of series in the later rounds.",
    ],
    faqs: [
      { q: "How do I join a COD Mobile tournament on Hash?", a: "Pick a Call of Duty Mobile tournament on hashforgamers.com/tournaments or in the Hash app, log in and enter solo or with your team." },
      { q: "Are there free entry COD Mobile tournaments?", a: "Yes. Some are free and some have an entry fee, and each tournament shows which before you register." },
      { q: "Where do I get match details for COD Mobile tournaments?", a: "Room details and the schedule appear on the tournament page before match time." },
      { q: "Is there prize money in COD Mobile tournaments?", a: "Some have prizes. Each tournament lists them before you enter, and the host pays them straight to the winners." },
    ],
  },
  {
    slug: "clash-royale",
    name: "Clash Royale",
    full: "Clash Royale",
    title: "Clash Royale Tournaments in India",
    description:
      "Join Clash Royale tournaments in India on Hash: 1v1 brackets, free and paid entry, schedules, rules and results, all in one place.",
    keywords: ["Clash Royale tournament", "Clash Royale tournament India", "Clash Royale tournaments to join", "Clash Royale tournament prize money", "Clash Royale tournament rules"],
    lines: ["Clash Royale", "tournaments."],
    intro:
      "1v1 Clash Royale tournaments with brackets, rules and results on Hash.",
    format: [
      "Clash Royale is a 1v1 real-time strategy card game, so tournaments are individual.",
      "Events usually run as knockout brackets, with best-of-three or best-of-five series in later rounds.",
      "Rules can limit deck changes between games, so check them before you register.",
    ],
    faqs: [
      { q: "How do I join a Clash Royale tournament on Hash?", a: "Pick a Clash Royale tournament on hashforgamers.com/tournaments or in the Hash app, log in and enter." },
      { q: "Are Clash Royale tournaments free to join?", a: "Some are free and some have an entry fee. Every tournament on Hash shows which, along with any prizes, before you enter." },
      { q: "What are common Clash Royale tournament rules?", a: "Rules usually cover the series length, deck changes between games and what to do if a player disconnects. Each tournament page lists its rules." },
      { q: "Do Clash Royale tournaments have prize money?", a: "Some do. Each tournament lists its prizes before you enter, and the host pays them straight to the winners." },
    ],
  },
  {
    slug: "tekken",
    name: "Tekken",
    full: "Tekken",
    title: "Tekken Tournaments in India",
    description:
      "Play Tekken tournaments in India on Hash: 1v1 brackets online and at gaming cafes, free and paid entry, schedules and results.",
    keywords: ["Tekken tournament", "Tekken tournament India", "Tekken tournament near me", "Tekken 8 tournament", "fighting game tournament near me"],
    lines: ["Tekken", "tournaments."],
    intro:
      "1v1 Tekken tournaments with brackets and results on Hash. Play online or at a gaming cafe near you.",
    format: [
      "Tekken tournaments are 1v1, played on PlayStation, Xbox or PC.",
      "Most use double elimination brackets, so a player has to lose twice to be knocked out.",
      "Sets are usually best of three or best of five games, each played to a set number of rounds.",
    ],
    faqs: [
      { q: "How do I join a Tekken tournament on Hash?", a: "Pick a Tekken tournament on hashforgamers.com/tournaments or in the Hash app, log in and enter." },
      { q: "Is there a Tekken tournament near me?", a: "Gaming cafes on Hash host tournaments at their venues. The tournaments page shows where each one is played. You can also book a console at a cafe near you to practise." },
      { q: "What is double elimination in Tekken tournaments?", a: "Players who lose once drop to a losers bracket and can still fight their way back to the grand final. A second loss knocks them out." },
      { q: "Is there prize money in Tekken tournaments?", a: "Some have prizes. Each tournament lists its prizes and entry fee, if any, before you enter, and the host pays the winners directly." },
    ],
  },
].map((g) => ({ ...g, steps: JOIN_STEPS(g.name) }));

export const getTournamentGame = (slug) => TOURNAMENT_GAMES.find((g) => g.slug === slug);
