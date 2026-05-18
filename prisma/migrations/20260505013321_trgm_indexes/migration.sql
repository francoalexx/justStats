-- pg_trgm GIN indexes (Prisma schema can't model expression GIN indexes directly)

CREATE INDEX IF NOT EXISTS players_full_name_trgm_idx
  ON "players" USING GIN ("full_name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS teams_name_trgm_idx
  ON "teams" USING GIN ("name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS teams_city_trgm_idx
  ON "teams" USING GIN ("city" gin_trgm_ops);

-- Hot-path threshold-query partial index: most common over/under filters target 20+ pts
CREATE INDEX IF NOT EXISTS player_game_logs_pts_20plus_idx
  ON "player_game_logs" ("player_id", "game_date" DESC)
  WHERE "pts" >= 20;

-- Expression index for "double-double / triple-double-ish" sum queries (PRA = pts+reb+ast)
CREATE INDEX IF NOT EXISTS player_game_logs_pra_idx
  ON "player_game_logs" ((pts + reb + ast));
