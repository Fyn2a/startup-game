import type { CityId, StartupProfile, StartupStage } from '../types/startup';

interface Rule {
  keywords: readonly string[];
  reply: (startup: StartupProfile) => string;
}

const STAGE_LINES: Record<StartupStage, string> = {
  'Garage/Bootstrapped': "We're bootstrapped and still at the garage stage.",
  Seed: "We're at the Seed stage.",
  'Series A': "We're at the Series A stage.",
  'Series B': "We're at the Series B stage.",
  'Early Stage': "We're still at an early stage.",
  Growth: "We're in our growth stage.",
  'National Anchor': "We're a national anchor, so our job is to help a whole industry stand up.",
  Foundation: "We're a foundation, so we work for a mission rather than a funding round.",
};

const introduce = ({ companyName, founder, oneLinePitch }: StartupProfile): string =>
  `I'm ${founder.name}, ${founder.role} at ${companyName}. ${oneLinePitch}`;
const describeCompany = ({ companyName, oneLinePitch, keyProblem }: StartupProfile): string =>
  `Here's ${companyName} in one line. ${oneLinePitch} ${keyProblem}`;
/** Riyadh's organizations are real, so a place on the map must not pass for their address. */
const describeSpot = ({ cityId, companyName, valleySpot }: StartupProfile): string =>
  cityId === 'riyadh'
    ? `On this map you'll find me at ${valleySpot}. That's a spot in the game, so check ${companyName}'s website for the real address.`
    : `You're looking at it: ${valleySpot}. That's home for ${companyName}.`;

/**
 * More ways to ask about a subject. They count towards the startup's own topic
 * that lists the subject as a keyword, so its written answer is the one used.
 */
const SYNONYMS: Record<string, readonly string[]> = {
  money: [
    'pricing', 'price', 'cost', 'revenue', 'sell', 'subscription', 'monetize', 'monetise', 'profit', 'profitable',
    'income', 'earn', 'charge', 'fee', 'pay', 'buy', 'purchase', 'expensive', 'afford',
    'how much does', 'how much is', 'how much for',
  ],
  funding: [
    'fund', 'raising', 'invest', 'investment', 'vc', 'backer', 'backed', 'valuation', 'runway', 'burn rate',
    // Outweigh "money" in "How much money have you raised?"
    'you raise', 'you raised', 'company raise', 'company raised', 'is your valuation',
  ],
  science: [
    'scientific', 'technology', 'tech', 'technical', 'biology', 'research', 'ai',
    'how does it work', 'how does this work', 'how does that work', 'does it work', 'how it works',
  ],
  team: [
    'staff', 'colleague', 'coworker', 'career', 'internship', 'intern', 'recruiting', 'join', 'work here',
    'work for you',
  ],
  customers: ['client', 'user', 'buyer', 'market', 'audience', 'who uses', 'who buys', 'who is it for', 'whos it for'],
  competition: [
    'compete', 'competing', 'versus', 'vs', 'unique', 'special', 'better than', 'stand out', 'advantage', 'moat',
  ],
  challenge: [
    'difficult', 'difficulty', 'hard', 'harder', 'struggle', 'obstacle', 'worry', 'worried', 'setback', 'downside',
    'limitation', 'go wrong', 'goes wrong', 'keeps you up',
  ],
  origin: [
    'did you start', 'start the company', 'start this company', 'start your company', 'begin', 'began', 'founded', 'inspiration', 'motivation', 'motivated', 'history', 'where are you from',
    'why here',
  ],
  future: [
    'when will', 'ship', 'shipping', 'vision', 'upcoming', 'long term', 'ambition', 'dream', 'milestone', 'see yourself', '5 years', 'five years',
    '10 years', 'ten years',
  ],
  'vision 2030': [
    'saudi vision', 'national strategy', 'biotechnology strategy', 'biotech strategy', 'national biotechnology strategy',
    'localize', 'localise', 'localization', 'localisation', 'self sufficient', 'self sufficiency', 'diversification',
  ],
  sfda: [
    'saudi food and drug authority', 'food and drug authority', 'regulator', 'regulation', 'regulatory', 'regulated',
    'compliance', 'fda',
  ],
  riyadh: ['saudi', 'saudi arabia', 'ksa', 'kingdom', 'why riyadh', 'middle east', 'gulf', 'gcc', 'mena'],
  genomics: ['genome', 'gene', 'genetic', 'dna', 'sequencing', 'sequence', 'sequencer', 'bioinformatics', 'precision medicine'],
  biomanufacturing: [
    'manufacture', 'manufacturing', 'manufacturer', 'bioprocess', 'bioprocessing', 'bioreactor', 'production', 'factory',
    'cdmo', 'gmp', 'biologic', 'biosimilar',
  ],
  fun: ['for fun', 'free time', 'spare time', 'outside of work', 'outside work', 'weekend', 'relax'],
};

/** Built-in subjects, answered from the facts that every startup has. */
const FACT_RULES: readonly Rule[] = [
  {
    // The phrases outweigh "problem", which alone usually asks about the company's own troubles.
    keywords: [
      'solve', 'solving', 'problem do you solve', 'problem you solve', 'problem does your company', 'company solve',
      'product solve', 'problem are you', 'problem you are', 'problem youre', 'problem solved', 'key problem',
      'tackle', 'tackling', 'address', 'addressing', 'fixing', 'pain point',
      'why does it matter', 'why does this matter', 'why is it important', 'why is this important',
    ],
    reply: ({ companyName, keyProblem }) => `${keyProblem} That's the problem ${companyName} is here to solve.`,
  },
  {
    keywords: [
      'team', 'people', 'employee', 'team size', 'company size', 'size of your team', 'size of the team', 'headcount',
      'how big is your team', 'how big is the team', 'how big is your company', 'how big is the company',
      'how large is your team', 'how large is the team', 'how large is your company', 'how big are you',
      'how many employees', 'how many of you', 'how many people work', 'how many people are on',
      'how many people are in', 'how many people do you',
    ],
    reply: ({ companyName, teamSize, stage }) => `${companyName} is ${teamSize} right now. ${STAGE_LINES[stage]}`,
  },
  {
    keywords: [
      'stage', 'funding stage', 'stage of funding', 'how far along', 'how early', 'which round', 'what round',
      'which series', 'what series', 'funding', 'funded', 'raise', 'raised', 'investor', 'bootstrapped',
    ],
    reply: (startup) => {
      const details = topicAbout(startup, 'funding')?.response ?? `The team is ${startup.teamSize}.`;
      return `${STAGE_LINES[startup.stage]} ${details}`;
    },
  },
  {
    keywords: [
      'located', 'location', 'headquarters', 'headquartered', 'hq', 'office', 'your address', 'you based',
      'company based', 'where is your lab', 'where is the lab', 'wheres your lab',
    ],
    reply: describeSpot,
  },
  {
    keywords: [
      'industry', 'sector', 'your field', 'what field', 'which field', 'what space', 'category', 'kind of company',
      'type of company', 'kind of startup', 'type of startup', 'kind of business', 'type of business',
    ],
    reply: ({ industry, oneLinePitch }) => `On paper, our industry is ${industry}. In plain words: ${oneLinePitch}`,
  },
  {
    keywords: [
      'your name', 'your role', 'your title', 'your job', 'ceo', 'founder', 'introduce yourself', 'who founded',
      'who started',
    ],
    reply: introduce,
  },
  {
    keywords: ['pitch', 'elevator pitch', 'one liner', 'nutshell', 'summary', 'summarize', 'overview'],
    reply: describeCompany,
  },
];

/** General knowledge of a city, for startups without a topic of their own about it. */
const CITY_RULES: Record<CityId, readonly Rule[]> = {
  silicon_valley: [],
  riyadh: [
    {
      keywords: ['vision 2030', ...SYNONYMS['vision 2030'] ?? []],
      reply: ({ companyName }) =>
        'Vision 2030 is Saudi Arabia\'s plan to diversify its economy. The National Biotechnology Strategy, launched in ' +
        `January 2024, focuses on vaccines, biomanufacturing, genomics and plant optimization. That's the backdrop for ${companyName}.`,
    },
    {
      keywords: ['sfda', ...SYNONYMS.sfda ?? []],
      reply: ({ companyName }) =>
        'The SFDA is the Saudi Food and Drug Authority, which regulates medicines and medical devices here. ' +
        `I can't speak to any particular filing, so check with ${companyName} or the SFDA for that.`,
    },
    {
      keywords: ['kafd', 'king abdullah financial district', 'financial district'],
      reply: () => 'KAFD is the King Abdullah Financial District, the cluster of angular glass towers in north Riyadh. On this map it\'s the northeast corner.',
    },
    {
      keywords: ['kacst', 'king abdulaziz city', 'the garage'],
      reply: () => 'KACST is King Abdulaziz City for Science and Technology, the national research organization in Riyadh. The Garage is its hub for startups. On this map they share the southwest corner.',
    },
    {
      keywords: ['metro', 'riyadh metro', 'king fahd', 'olaya', 'diriyah'],
      reply: () => 'This map squeezes a few Riyadh landmarks together: Olaya and Diriyah in the northwest, KAFD in the northeast, and King Fahd Road and the metro in between. The real distances are a good deal longer.',
    },
    {
      keywords: ['genomic', ...SYNONYMS.genomics ?? []],
      reply: ({ companyName, oneLinePitch }) =>
        `Genomics means reading and making sense of DNA, and it's one of the focus areas of the National Biotechnology Strategy. As for ${companyName}: ${oneLinePitch}`,
    },
    {
      keywords: ['biomanufacturing', ...SYNONYMS.biomanufacturing ?? []],
      reply: ({ companyName, oneLinePitch }) =>
        `Biomanufacturing means using living cells to make medicines such as vaccines and antibodies, and Saudi Arabia wants to do more of it at home. As for ${companyName}: ${oneLinePitch}`,
    },
    {
      keywords: ['riyadh', ...SYNONYMS.riyadh ?? []],
      reply: ({ companyName }) =>
        `Riyadh is the capital of Saudi Arabia, and its biotech scene is growing under Vision 2030. ${companyName} is part of that story.`,
    },
  ],
};

const COMPANY_WORDS = [
  'your company', 'the company', 'this company', 'your startup', 'the startup', 'this startup', 'your business',
  'your product', 'the product',
];

/** Loosely worded questions and small talk, considered only when no particular subject came up. */
const GENERAL_RULES: readonly Rule[] = [
  {
    keywords: [
      'where are you', 'where are we', 'where am i', 'where is your company', 'where is the company',
      'where do you work', 'this place', 'this spot',
    ],
    reply: describeSpot,
  },
  {
    // The startup's name counts as "your company". Merely mentioning it is not enough:
    // "Is PipettePal waterproof?" deserves an honest "I don't know".
    keywords: [
      ...COMPANY_WORDS.flatMap((it) => [`what is ${it}`, `whats ${it}`, `about ${it}`, `describe ${it}`, `explain ${it}`]),
      ...COMPANY_WORDS.map((it) => `what does ${it} do`),
      'what do you do', 'what do you make', 'what are you building',
      'what are you making', 'what are you working on', 'what is this', 'whats this',
    ],
    reply: describeCompany,
  },
  {
    keywords: [
      'who are you', 'about you', 'about yourself', 'hi', 'hello', 'hey', 'good morning', 'good afternoon',
      'nice to meet you', 'how are you',
    ],
    reply: introduce,
  },
  {
    keywords: ['thanks', 'thank you', 'bye', 'goodbye', 'see you'],
    reply: ({ companyName }) => `Thanks for stopping by ${companyName}! Come back any time you have another question.`,
  },
];

function singular(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  return word.length > 3 && /[^su]s$/.test(word) ? word.slice(0, -1) : word;
}

/** Lowercase words without punctuation, accents or a plural "s", so that small differences do not matter. */
function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/['’‘`\p{M}]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .map(singular)
    .join(' ');
}

/** First words of company names that mean something else on their own. */
const GENERIC_NAMES: ReadonlySet<string> = new Set(['biotech']);

/** "What does PipettePal do?" asks the same as "What does your company do?" */
function replaceCompanyName(question: string, companyName: string): string {
  // "Biotech Innovations (BIC)" goes by both names.
  const [name = '', alias = ''] = companyName.split('(').map(normalize);
  const [firstWord = ''] = name.split(' ');
  let padded = ` ${question} `;
  // People drop endings such as "Bio" or "Labs", but a very short first word would match too much.
  const shortName = firstWord.length > 4 && !GENERIC_NAMES.has(firstWord) ? firstWord : '';
  for (const wanted of [normalize(companyName), name, alias, shortName]) {
    if (wanted) padded = padded.replaceAll(` ${wanted} `, ' your company ');
  }
  return padded.trim();
}

function topicAbout(startup: StartupProfile, subject: string): StartupProfile['offlineTopics'][number] | undefined {
  const wanted = normalize(subject);
  return startup.offlineTopics.find(({ keywords }) => keywords.some((keyword) => normalize(keyword) === wanted));
}

/**
 * The startup's own topics, each with the synonyms for its subjects. Science goes
 * last, to lose ties: its keywords are the things that any question may mention,
 * as in "Are your viruses dangerous?"
 */
function topicRules(startup: StartupProfile): Rule[] {
  const science = topicAbout(startup, 'science');
  const topics = startup.offlineTopics.filter((topic) => topic !== science);
  if (science) topics.push(science);
  return topics.map((topic) => ({
    keywords: [
      ...topic.keywords,
      ...Object.entries(SYNONYMS).flatMap(([subject, words]) => (topicAbout(startup, subject) === topic ? words : [])),
    ],
    reply: () => topic.response,
  }));
}

/** Longer phrases say more about what is being asked than single words do. */
function score(question: string, { keywords }: Rule): number {
  const padded = ` ${question} `;
  let total = 0;
  for (const keyword of new Set(keywords.map(normalize))) {
    if (keyword && padded.includes(` ${keyword} `)) total += keyword.split(' ').length * 2 - 1;
  }
  return total;
}

/** The highest score wins; the earlier rule does if they are equal. */
function bestRule(question: string, rules: readonly Rule[]): Rule | null {
  let best: Rule | null = null;
  let bestScore = 0;
  for (const rule of rules) {
    const points = score(question, rule);
    if (points > bestScore) {
      best = rule;
      bestScore = points;
    }
  }
  return best;
}

/** Answers without any AI. The same question always gets the same answer. */
export function offlineReply(startup: StartupProfile, question: string): string {
  const asked = normalize(question);
  const starter = startup.starterQuestions.find((item) => normalize(item.question) === asked);
  if (starter) return starter.offlineAnswer;

  const text = replaceCompanyName(asked, startup.companyName);
  const rule = bestRule(text, [...topicRules(startup), ...FACT_RULES, ...CITY_RULES[startup.cityId]]) ?? bestRule(text, GENERAL_RULES);
  return rule?.reply(startup) ?? startup.offlineFallback;
}
