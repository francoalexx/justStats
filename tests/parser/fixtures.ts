import { buildDictionary } from '@/lib/parser/dictionary';

export const TEST_PLAYERS = [
  { fullName: 'LeBron James', slug: 'lebron-james-2544' },
  { fullName: 'Stephen Curry', slug: 'stephen-curry-201939' },
  { fullName: 'Kevin Durant', slug: 'kevin-durant-201142' },
  { fullName: 'Giannis Antetokounmpo', slug: 'giannis-antetokounmpo-203507' },
  { fullName: 'Nikola Jokic', slug: 'nikola-jokic-203999' },
  { fullName: 'Luka Doncic', slug: 'luka-doncic-1629029' },
  { fullName: 'Joel Embiid', slug: 'joel-embiid-203954' },
  { fullName: 'Jayson Tatum', slug: 'jayson-tatum-1628369' },
  { fullName: 'Anthony Edwards', slug: 'anthony-edwards-1630162' },
  { fullName: 'Shai Gilgeous-Alexander', slug: 'shai-gilgeous-alexander-1628983' },
  { fullName: 'Tyrese Maxey', slug: 'tyrese-maxey-1630178' },
  { fullName: 'Victor Wembanyama', slug: 'victor-wembanyama-1641705' },
  { fullName: 'Jaylen Brown', slug: 'jaylen-brown-1627759' },
  { fullName: 'Kawhi Leonard', slug: 'kawhi-leonard-202695' },
  { fullName: 'Bam Adebayo', slug: 'bam-adebayo-1628389' },
];

export const TEST_TEAMS = [
  { name: 'Lakers', city: 'Los Angeles', abbreviation: 'LAL', slug: 'lakers' },
  { name: 'Celtics', city: 'Boston', abbreviation: 'BOS', slug: 'celtics' },
  { name: 'Warriors', city: 'Golden State', abbreviation: 'GSW', slug: 'warriors' },
  { name: 'Thunder', city: 'Oklahoma City', abbreviation: 'OKC', slug: 'thunder' },
  { name: 'Nuggets', city: 'Denver', abbreviation: 'DEN', slug: 'nuggets' },
  { name: 'Mavericks', city: 'Dallas', abbreviation: 'DAL', slug: 'mavericks' },
  { name: '76ers', city: 'Philadelphia', abbreviation: 'PHI', slug: '76ers' },
  { name: 'Heat', city: 'Miami', abbreviation: 'MIA', slug: 'heat' },
  { name: 'Knicks', city: 'New York', abbreviation: 'NYK', slug: 'knicks' },
  { name: 'Bucks', city: 'Milwaukee', abbreviation: 'MIL', slug: 'bucks' },
  { name: 'Spurs', city: 'San Antonio', abbreviation: 'SAS', slug: 'spurs' },
  { name: 'Timberwolves', city: 'Minnesota', abbreviation: 'MIN', slug: 'timberwolves' },
];

export const TEST_DICT = buildDictionary({ players: TEST_PLAYERS, teams: TEST_TEAMS });
