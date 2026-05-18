import { z } from 'zod';

export const intentEnum = z.enum([
  'player_season_stats',
  'player_career',
  'player_game_log',
  'player_vs_team',
  'player_last_n_games',
  'player_threshold',
  'league_leader',
  'team_record',
  'team_vs_team',
  'player_on_date',
  'player_rank',
  'invalid',
]);
export type Intent = z.infer<typeof intentEnum>;

export const statKeyEnum = z.enum([
  'pts',
  'reb',
  'ast',
  'stl',
  'blk',
  'tov',
  'fg3m',
  'fgm',
  'ftm',
  'min',
  'pra', // pts+reb+ast aggregate
  'pr', // pts+reb
  'pa', // pts+ast
]);
export type StatKey = z.infer<typeof statKeyEnum>;

export const comparatorEnum = z.enum(['gte', 'lte', 'gt', 'lt', 'eq']);
export type Comparator = z.infer<typeof comparatorEnum>;

export const windowSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('season') }),
  z.object({ type: z.literal('career') }),
  z.object({ type: z.literal('last_n_games'), n: z.number().int().positive() }),
  z.object({ type: z.literal('date'), date: z.string() }),
]);
export type QueryWindow = z.infer<typeof windowSchema>;

export const parsedQuerySchema = z.object({
  intent: intentEnum,
  player: z.string().optional(),
  player2: z.string().optional(),
  team: z.string().optional(),
  opponent: z.string().optional(),
  stat: statKeyEnum.optional(),
  season: z.string().optional(),
  threshold: z.number().optional(),
  comparator: comparatorEnum.optional(),
  window: windowSchema.optional(),
  rank: z.number().int().positive().optional(),
  reason: z.string().optional(),
});
export type ParsedQuery = z.infer<typeof parsedQuerySchema>;
