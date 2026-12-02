import type { Continent } from './countries'

export type Era = 'pre-1900' | '1900-1945' | 'cold-war' | 'modern'

export const ERAS: readonly { readonly id: Era; readonly label: string; readonly range: string }[] = [
  { id: 'pre-1900', label: 'Before 1900', range: 'Ended before 1900' },
  { id: '1900-1945', label: '1900–1945', range: 'Ended 1900–1945' },
  { id: 'cold-war', label: 'Cold War', range: 'Ended 1946–1991' },
  { id: 'modern', label: 'Since 1992', range: 'Ended after 1991' },
]

export interface HistoricalFlag {
  readonly id: string
  readonly name: string
  /** Years this flag was in use. */
  readonly from: number
  readonly to: number
  readonly continent: Continent
  /** Present-day countries that cover (most of) the same land. */
  readonly successors: readonly string[]
  readonly story: string
}

export function eraOf(flag: HistoricalFlag): Era {
  if (flag.to < 1900) return 'pre-1900'
  if (flag.to <= 1945) return '1900-1945'
  if (flag.to <= 1991) return 'cold-war'
  return 'modern'
}

export const HISTORICAL_FLAGS: readonly HistoricalFlag[] = [
  {
    id: 'denmark-norway',
    name: 'Denmark–Norway',
    from: 1537,
    to: 1814,
    continent: 'Europe',
    successors: ['dk', 'no', 'is'],
    story:
      'For almost 300 years Norway was ruled from Copenhagen, and the Danish Dannebrog flew over Norwegian ships and forts. After the union ended in 1814, Norway designed its own flag in 1821 by adding a blue cross to the red and white.',
  },
  {
    id: 'great-britain-1707',
    name: 'Kingdom of Great Britain',
    from: 1707,
    to: 1801,
    continent: 'Europe',
    successors: ['gb'],
    story:
      "The first Union Flag combined England's red St George's cross with Scotland's white saltire. When Ireland joined in 1801, the red St Patrick's saltire was added, giving today's Union Jack.",
  },
  {
    id: 'texas',
    name: 'Republic of Texas',
    from: 1839,
    to: 1845,
    continent: 'North America',
    successors: ['us'],
    story:
      'Texas was an independent country for almost ten years after breaking away from Mexico in 1836. It joined the United States in 1845, and its "Lone Star" flag is still the state flag today.',
  },
  {
    id: 'hawaii',
    name: 'Kingdom of Hawaii',
    from: 1845,
    to: 1893,
    continent: 'Oceania',
    successors: ['us'],
    story:
      'The Hawaiian kingdom mixed the British Union Jack with eight stripes, one for each main island. The monarchy was overthrown in 1893 and Hawaii later became a US state, which still uses the same flag.',
  },
  {
    id: 'norway-union',
    name: 'Norway (union with Sweden)',
    from: 1844,
    to: 1899,
    continent: 'Europe',
    successors: ['no'],
    story:
      'During the union with Sweden, both flags carried a "union mark" in the corner mixing Norwegian and Swedish colours. Norwegians nicknamed it "sildesalaten" (the herring salad). It was removed from the merchant flag in 1899, six years before Norway became fully independent.',
  },
  {
    id: 'russia-imperial',
    name: 'Russian Empire (imperial colours)',
    from: 1858,
    to: 1883,
    continent: 'Europe',
    successors: ['ru', 'ua', 'by', 'fi', 'pl', 'ee', 'lv', 'lt', 'md', 'ge', 'am', 'az', 'kz', 'uz', 'tm', 'kg', 'tj'],
    story:
      "Black, yellow and white came from the colours of the imperial coat of arms: a black eagle on gold. In 1883 the white-blue-red tricolour took over, and that is the flag Russia uses again today.",
  },
  {
    id: 'congo-free-state',
    name: 'Congo Free State',
    from: 1885,
    to: 1908,
    continent: 'Africa',
    successors: ['cd'],
    story:
      "Despite its name, the Congo Free State was the private property of King Leopold II of Belgium, whose regime was notorious for its brutality. The blue flag with a gold star lived on: today's DR Congo flag still has a yellow star on blue.",
  },
  {
    id: 'german-empire',
    name: 'German Empire',
    from: 1871,
    to: 1918,
    continent: 'Europe',
    successors: ['de'],
    story:
      "Black and white came from Prussia and red from the Hanseatic trading cities. The empire ended with the First World War, and the Weimar Republic chose black, red and gold instead.",
  },
  {
    id: 'ottoman',
    name: 'Ottoman Empire',
    from: 1844,
    to: 1922,
    continent: 'Asia',
    successors: ['tr', 'sy', 'iq', 'lb', 'jo', 'il', 'ps'],
    story:
      'For six centuries the Ottomans ruled large parts of the Middle East, North Africa and the Balkans. The red flag with a white crescent and star was adopted in 1844 and lives on almost unchanged as the flag of Turkey.',
  },
  {
    id: 'roc-five-races',
    name: 'Republic of China (Five Races)',
    from: 1912,
    to: 1928,
    continent: 'Asia',
    successors: ['cn', 'tw', 'mn'],
    story:
      "China's first republican flag had five stripes for the five main peoples: Han (red), Manchu (yellow), Mongol (blue), Hui (white) and Tibetan (black). It was replaced by the Nationalist flag that Taiwan still uses.",
  },
  {
    id: 'italy-kingdom',
    name: 'Kingdom of Italy',
    from: 1861,
    to: 1946,
    continent: 'Europe',
    successors: ['it'],
    story:
      'The green, white and red tricolour carried the shield of the House of Savoy, the royal family that unified Italy. When Italians voted to become a republic in 1946, the shield was removed.',
  },
  {
    id: 'egypt-kingdom',
    name: 'Kingdom of Egypt',
    from: 1922,
    to: 1953,
    continent: 'Africa',
    successors: ['eg'],
    story:
      "The green flag's three stars are said to stand for Egypt's Muslims, Christians and Jews. The monarchy was abolished after the 1952 revolution.",
  },
  {
    id: 'saar',
    name: 'Saar Protectorate',
    from: 1947,
    to: 1956,
    continent: 'Europe',
    successors: ['de'],
    story:
      'After the Second World War the Saarland was a French-run protectorate with its own flag, stamps and even its own team at the 1952 Olympics. Its people voted to rejoin West Germany, which happened in 1957.',
  },
  {
    id: 'south-vietnam',
    name: 'South Vietnam',
    from: 1955,
    to: 1975,
    continent: 'Asia',
    successors: ['vn'],
    story:
      'The Republic of Vietnam used a yellow flag with three red stripes, said to represent the north, centre and south of the country. It disappeared when Saigon fell in 1975 and Vietnam was reunified.',
  },
  {
    id: 'uar',
    name: 'United Arab Republic',
    from: 1958,
    to: 1971,
    continent: 'Africa',
    successors: ['eg', 'sy'],
    story:
      'Egypt and Syria merged into one country in 1958, with one green star for each. Syria left in 1961 but Egypt kept the name until 1971. Syria flies the same flag again today.',
  },
  {
    id: 'upper-volta',
    name: 'Upper Volta',
    from: 1959,
    to: 1984,
    continent: 'Africa',
    successors: ['bf'],
    story:
      'The stripes stood for the three branches of the Volta river: the Black, White and Red Volta. In 1984 the country was renamed Burkina Faso, "the land of upright people", with a new red and green flag.',
  },
  {
    id: 'mauritania-1959',
    name: 'Mauritania (until 2017)',
    from: 1959,
    to: 2017,
    continent: 'Africa',
    successors: ['mr'],
    story:
      'For almost 60 years Mauritania flew a green flag with a gold crescent and star. In 2017 red stripes were added at the top and bottom to honour those who fought for independence.',
  },
  {
    id: 'tanganyika',
    name: 'Tanganyika',
    from: 1961,
    to: 1964,
    continent: 'Africa',
    successors: ['tz'],
    story:
      "Tanganyika's flag lasted only three years. In 1964 it united with the island of Zanzibar, and the new country Tanzania combined both flags with a diagonal band.",
  },
  {
    id: 'rwanda-1962',
    name: 'Rwanda (until 2001)',
    from: 1962,
    to: 2001,
    continent: 'Africa',
    successors: ['rw'],
    story:
      'A big black "R" set Rwanda apart from Guinea, which had the same colours. After the 1994 genocide the flag was associated with violence, and a new flag with a sun was adopted in 2001.',
  },
  {
    id: 'ghana-1964',
    name: 'Ghana (1964–1966)',
    from: 1964,
    to: 1966,
    continent: 'Africa',
    successors: ['gh'],
    story:
      "Under President Nkrumah's one-party state, the middle stripe turned from gold to white, the colour of his party. After he was overthrown in 1966 the gold stripe came back.",
  },
  {
    id: 'biafra',
    name: 'Biafra',
    from: 1967,
    to: 1970,
    continent: 'Africa',
    successors: ['ng'],
    story:
      'Biafra broke away from Nigeria in 1967. The rising sun stood for a glorious future, but the civil war and famine that followed cost over a million lives, and Biafra rejoined Nigeria in 1970.',
  },
  {
    id: 'libya-1977',
    name: 'Libya (1977–2011)',
    from: 1977,
    to: 2011,
    continent: 'Africa',
    successors: ['ly'],
    story:
      "Under Muammar Gaddafi, Libya had the world's only plain, single-colour national flag: all green, the colour of his political ideas. After his fall in 2011, the older red, black and green flag returned.",
  },
  {
    id: 'south-africa-1928',
    name: 'South Africa (1928–1994)',
    from: 1928,
    to: 1994,
    continent: 'Africa',
    successors: ['za'],
    story:
      'The orange, white and blue came from an old Dutch flag. In the middle were three small flags: the British Union Jack and the flags of the two Boer republics. It was replaced when apartheid ended and Nelson Mandela became president in 1994.',
  },
  {
    id: 'ussr',
    name: 'Soviet Union',
    from: 1922,
    to: 1991,
    continent: 'Europe',
    successors: ['ru', 'ua', 'by', 'md', 'ee', 'lv', 'lt', 'ge', 'am', 'az', 'kz', 'uz', 'tm', 'kg', 'tj'],
    story:
      'The hammer and sickle stood for industrial workers and farmers, and the star for the Communist Party. When the Soviet Union dissolved in December 1991, it split into 15 independent countries.',
  },
  {
    id: 'gdr',
    name: 'East Germany',
    from: 1959,
    to: 1990,
    continent: 'Europe',
    successors: ['de'],
    story:
      "Both German states used black, red and gold. In 1959 East Germany added its emblem of a hammer, compass and ring of rye: workers, intellectuals and farmers. It disappeared at reunification in October 1990.",
  },
  {
    id: 'czechoslovakia',
    name: 'Czechoslovakia',
    from: 1920,
    to: 1992,
    continent: 'Europe',
    successors: ['cz', 'sk'],
    story:
      'When Czechoslovakia peacefully split in 1993 (the "Velvet Divorce"), the two countries agreed not to use the old flag. The Czech Republic kept it anyway, so this historical flag is also a modern one.',
  },
  {
    id: 'yugoslavia',
    name: 'Yugoslavia',
    from: 1946,
    to: 1992,
    continent: 'Europe',
    successors: ['si', 'hr', 'ba', 'rs', 'me', 'mk', 'xk'],
    story:
      "Socialist Yugoslavia put a red star on the pan-Slavic blue, white and red. In the wars of the 1990s it broke apart, and the land is now shared by seven countries.",
  },
  {
    id: 'serbia-montenegro',
    name: 'Serbia and Montenegro',
    from: 1992,
    to: 2006,
    continent: 'Europe',
    successors: ['rs', 'me'],
    story:
      "What was left of Yugoslavia kept a plain blue, white and red flag. Montenegro voted for independence in 2006, and the union's flag was lowered for good.",
  },
]
