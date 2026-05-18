import { createHash } from 'node:crypto';

const PLAYER_ALIASES: Record<string, string> = {
  'steph curry': 'stephen curry',
  steph: 'stephen curry',
  curry: 'stephen curry',
  lebron: 'lebron james',
  king: 'lebron james',
  kd: 'kevin durant',
  durant: 'kevin durant',
  giannis: 'giannis antetokounmpo',
  'greek freak': 'giannis antetokounmpo',
  jokic: 'nikola jokic',
  joker: 'nikola jokic',
  embiid: 'joel embiid',
  'the process': 'joel embiid',
  wemby: 'victor wembanyama',
  ad: 'anthony davis',
  tatum: 'jayson tatum',
  shai: 'shai gilgeous-alexander',
  sga: 'shai gilgeous-alexander',
  harden: 'james harden',
  luka: 'luka doncic',
  'luka magic': 'luka doncic',
  cp3: 'chris paul',
  kawhi: 'kawhi leonard',
  klaw: 'kawhi leonard',
  pg13: 'paul george',
  'jimmy buckets': 'jimmy butler',
  bron: 'lebron james',
  unc: 'lebron james',
};

const TEAM_ALIASES: Record<string, string> = {
  lakers: 'los angeles lakers',
  lal: 'los angeles lakers',
  celtics: 'boston celtics',
  bos: 'boston celtics',
  warriors: 'golden state warriors',
  gsw: 'golden state warriors',
  dubs: 'golden state warriors',
  heat: 'miami heat',
  mia: 'miami heat',
  knicks: 'new york knicks',
  nyk: 'new york knicks',
  thunder: 'oklahoma city thunder',
  okc: 'oklahoma city thunder',
  nuggets: 'denver nuggets',
  den: 'denver nuggets',
  bucks: 'milwaukee bucks',
  mil: 'milwaukee bucks',
  sixers: 'philadelphia 76ers',
  '76ers': 'philadelphia 76ers',
  phi: 'philadelphia 76ers',
  mavs: 'dallas mavericks',
  dal: 'dallas mavericks',
  suns: 'phoenix suns',
  phx: 'phoenix suns',
  spurs: 'san antonio spurs',
  sas: 'san antonio spurs',
  grizzlies: 'memphis grizzlies',
  mem: 'memphis grizzlies',
  pelicans: 'new orleans pelicans',
  nop: 'new orleans pelicans',
  rockets: 'houston rockets',
  hou: 'houston rockets',
  jazz: 'utah jazz',
  uta: 'utah jazz',
  kings: 'sacramento kings',
  sac: 'sacramento kings',
  blazers: 'portland trail blazers',
  trailblazers: 'portland trail blazers',
  por: 'portland trail blazers',
  clippers: 'la clippers',
  lac: 'la clippers',
  bulls: 'chicago bulls',
  chi: 'chicago bulls',
  pistons: 'detroit pistons',
  det: 'detroit pistons',
  cavs: 'cleveland cavaliers',
  cle: 'cleveland cavaliers',
  hawks: 'atlanta hawks',
  atl: 'atlanta hawks',
  hornets: 'charlotte hornets',
  cha: 'charlotte hornets',
  magic: 'orlando magic',
  orl: 'orlando magic',
  pacers: 'indiana pacers',
  ind: 'indiana pacers',
  raptors: 'toronto raptors',
  tor: 'toronto raptors',
  nets: 'brooklyn nets',
  bkn: 'brooklyn nets',
  wizards: 'washington wizards',
  was: 'washington wizards',
  timberwolves: 'minnesota timberwolves',
  twolves: 'minnesota timberwolves',
  wolves: 'minnesota timberwolves',
  min: 'minnesota timberwolves',
};

export function normalize(query: string): string {
  return (
    query
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[\u0300-\u036f]/g, '')
      // strip "." only when not between digits (preserve "28.5")
      .replace(/(?<!\d)\.(?!\d)/g, ' ')
      .replace(/[?!,;:'"]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export function resolvePlayerAlias(token: string): string | null {
  const norm = normalize(token);
  return PLAYER_ALIASES[norm] ?? null;
}

export function resolveTeamAlias(token: string): string | null {
  const norm = normalize(token);
  return TEAM_ALIASES[norm] ?? null;
}

export function queryHash(query: string): string {
  return createHash('sha256').update(normalize(query)).digest('hex').slice(0, 24);
}

export const PLAYER_ALIAS_KEYS = Object.keys(PLAYER_ALIASES);
export const TEAM_ALIAS_KEYS = Object.keys(TEAM_ALIASES);
export { PLAYER_ALIASES, TEAM_ALIASES };
