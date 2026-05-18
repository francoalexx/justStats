-- Enable pg_trgm for fuzzy player/team name search (used by /api/autocomplete)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "email_verified" TIMESTAMP(3),
    "image" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_account_id" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "session_token" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_tokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "saved_searches" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "parsed_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_players" (
    "user_id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,

    CONSTRAINT "favorite_players_pkey" PRIMARY KEY ("user_id","player_id")
);

-- CreateTable
CREATE TABLE "favorite_teams" (
    "user_id" TEXT NOT NULL,
    "team_id" TEXT NOT NULL,

    CONSTRAINT "favorite_teams_pkey" PRIMARY KEY ("user_id","team_id")
);

-- CreateTable
CREATE TABLE "leagues" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "colors" JSONB,

    CONSTRAINT "leagues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" TEXT NOT NULL,
    "league_id" TEXT NOT NULL,
    "nba_api_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "abbreviation" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "conference" TEXT,
    "division" TEXT,
    "logo_url" TEXT,
    "slug" TEXT NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "players" (
    "id" TEXT NOT NULL,
    "league_id" TEXT NOT NULL,
    "nba_api_id" BIGINT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "position" TEXT,
    "height_inches" INTEGER,
    "weight_lbs" INTEGER,
    "birth_date" TIMESTAMP(3),
    "college" TEXT,
    "draft_year" INTEGER,
    "draft_pick" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "headshot_url" TEXT,
    "current_team_id" TEXT,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seasons" (
    "id" TEXT NOT NULL,
    "league_id" TEXT NOT NULL,
    "year" TEXT NOT NULL,
    "season_type" TEXT NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "games" (
    "id" TEXT NOT NULL,
    "league_id" TEXT NOT NULL,
    "season_id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "home_team_id" TEXT NOT NULL,
    "away_team_id" TEXT NOT NULL,
    "home_score" INTEGER,
    "away_score" INTEGER,
    "nba_api_game_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "arena" TEXT,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_game_logs" (
    "id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "team_id" TEXT NOT NULL,
    "opponent_id" TEXT NOT NULL,
    "season_id" TEXT NOT NULL,
    "game_date" TIMESTAMP(3) NOT NULL,
    "home_away" TEXT NOT NULL,
    "min" INTEGER,
    "pts" INTEGER NOT NULL DEFAULT 0,
    "reb" INTEGER NOT NULL DEFAULT 0,
    "ast" INTEGER NOT NULL DEFAULT 0,
    "stl" INTEGER NOT NULL DEFAULT 0,
    "blk" INTEGER NOT NULL DEFAULT 0,
    "tov" INTEGER NOT NULL DEFAULT 0,
    "fgm" INTEGER NOT NULL DEFAULT 0,
    "fga" INTEGER NOT NULL DEFAULT 0,
    "fg_pct" DOUBLE PRECISION,
    "fg3m" INTEGER NOT NULL DEFAULT 0,
    "fg3a" INTEGER NOT NULL DEFAULT 0,
    "fg3_pct" DOUBLE PRECISION,
    "ftm" INTEGER NOT NULL DEFAULT 0,
    "fta" INTEGER NOT NULL DEFAULT 0,
    "ft_pct" DOUBLE PRECISION,
    "oreb" INTEGER NOT NULL DEFAULT 0,
    "dreb" INTEGER NOT NULL DEFAULT 0,
    "pf" INTEGER NOT NULL DEFAULT 0,
    "plus_minus" INTEGER,
    "extra_stats" JSONB,

    CONSTRAINT "player_game_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "team_game_logs" (
    "id" TEXT NOT NULL,
    "team_id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "opponent_id" TEXT NOT NULL,
    "season_id" TEXT NOT NULL,
    "game_date" TIMESTAMP(3) NOT NULL,
    "home_away" TEXT NOT NULL,
    "pts" INTEGER NOT NULL DEFAULT 0,
    "pts_allowed" INTEGER NOT NULL DEFAULT 0,
    "won" BOOLEAN NOT NULL,
    "reb" INTEGER NOT NULL DEFAULT 0,
    "ast" INTEGER NOT NULL DEFAULT 0,
    "tov" INTEGER NOT NULL DEFAULT 0,
    "fg_pct" DOUBLE PRECISION,
    "fg3_pct" DOUBLE PRECISION,
    "ft_pct" DOUBLE PRECISION,
    "extra_stats" JSONB,

    CONSTRAINT "team_game_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_season_averages" (
    "id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,
    "season_id" TEXT NOT NULL,
    "team_id" TEXT,
    "gp" INTEGER NOT NULL,
    "mpg" DOUBLE PRECISION NOT NULL,
    "ppg" DOUBLE PRECISION NOT NULL,
    "rpg" DOUBLE PRECISION NOT NULL,
    "apg" DOUBLE PRECISION NOT NULL,
    "spg" DOUBLE PRECISION NOT NULL,
    "bpg" DOUBLE PRECISION NOT NULL,
    "topg" DOUBLE PRECISION NOT NULL,
    "fg_pct" DOUBLE PRECISION,
    "fg3_pct" DOUBLE PRECISION,
    "ft_pct" DOUBLE PRECISION,
    "ts_pct" DOUBLE PRECISION,
    "per" DOUBLE PRECISION,
    "extra" JSONB,

    CONSTRAINT "player_season_averages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_career_stats" (
    "player_id" TEXT NOT NULL,
    "gp" INTEGER NOT NULL,
    "pts_total" INTEGER NOT NULL,
    "reb_total" INTEGER NOT NULL,
    "ast_total" INTEGER NOT NULL,
    "stl_total" INTEGER NOT NULL,
    "blk_total" INTEGER NOT NULL,
    "fg3m_total" INTEGER NOT NULL,
    "per_game" JSONB NOT NULL,

    CONSTRAINT "player_career_stats_pkey" PRIMARY KEY ("player_id")
);

-- CreateTable
CREATE TABLE "standings" (
    "id" TEXT NOT NULL,
    "season_id" TEXT NOT NULL,
    "team_id" TEXT NOT NULL,
    "wins" INTEGER NOT NULL,
    "losses" INTEGER NOT NULL,
    "pct" DOUBLE PRECISION NOT NULL,
    "gb" DOUBLE PRECISION,
    "conf_rank" INTEGER,
    "div_rank" INTEGER,
    "last_10" TEXT,
    "streak" TEXT,

    CONSTRAINT "standings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_cache" (
    "query_hash" TEXT NOT NULL,
    "normalized_query" TEXT NOT NULL,
    "parsed_json" JSONB NOT NULL,
    "response_json" JSONB NOT NULL,
    "hit_count" INTEGER NOT NULL DEFAULT 1,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_cache_pkey" PRIMARY KEY ("query_hash")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_provider_account_id_key" ON "accounts"("provider", "provider_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_token_key" ON "sessions"("session_token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_token_key" ON "verification_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE INDEX "saved_searches_user_id_created_at_idx" ON "saved_searches"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "leagues_code_key" ON "leagues"("code");

-- CreateIndex
CREATE UNIQUE INDEX "teams_nba_api_id_key" ON "teams"("nba_api_id");

-- CreateIndex
CREATE INDEX "teams_league_id_name_idx" ON "teams"("league_id", "name");

-- CreateIndex
CREATE INDEX "teams_league_id_city_idx" ON "teams"("league_id", "city");

-- CreateIndex
CREATE UNIQUE INDEX "teams_league_id_slug_key" ON "teams"("league_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "players_nba_api_id_key" ON "players"("nba_api_id");

-- CreateIndex
CREATE INDEX "players_league_id_full_name_idx" ON "players"("league_id", "full_name");

-- CreateIndex
CREATE INDEX "players_active_league_id_idx" ON "players"("active", "league_id");

-- CreateIndex
CREATE UNIQUE INDEX "players_league_id_slug_key" ON "players"("league_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "seasons_league_id_year_season_type_key" ON "seasons"("league_id", "year", "season_type");

-- CreateIndex
CREATE UNIQUE INDEX "games_nba_api_game_id_key" ON "games"("nba_api_game_id");

-- CreateIndex
CREATE INDEX "games_season_id_date_idx" ON "games"("season_id", "date");

-- CreateIndex
CREATE INDEX "games_home_team_id_date_idx" ON "games"("home_team_id", "date");

-- CreateIndex
CREATE INDEX "games_away_team_id_date_idx" ON "games"("away_team_id", "date");

-- CreateIndex
CREATE INDEX "player_game_logs_player_id_game_date_idx" ON "player_game_logs"("player_id", "game_date" DESC);

-- CreateIndex
CREATE INDEX "player_game_logs_opponent_id_player_id_idx" ON "player_game_logs"("opponent_id", "player_id");

-- CreateIndex
CREATE INDEX "player_game_logs_season_id_player_id_idx" ON "player_game_logs"("season_id", "player_id");

-- CreateIndex
CREATE UNIQUE INDEX "player_game_logs_player_id_game_id_key" ON "player_game_logs"("player_id", "game_id");

-- CreateIndex
CREATE INDEX "team_game_logs_team_id_game_date_idx" ON "team_game_logs"("team_id", "game_date");

-- CreateIndex
CREATE INDEX "team_game_logs_season_id_team_id_idx" ON "team_game_logs"("season_id", "team_id");

-- CreateIndex
CREATE UNIQUE INDEX "team_game_logs_team_id_game_id_key" ON "team_game_logs"("team_id", "game_id");

-- CreateIndex
CREATE INDEX "player_season_averages_season_id_ppg_idx" ON "player_season_averages"("season_id", "ppg" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "player_season_averages_player_id_season_id_key" ON "player_season_averages"("player_id", "season_id");

-- CreateIndex
CREATE INDEX "standings_season_id_conf_rank_idx" ON "standings"("season_id", "conf_rank");

-- CreateIndex
CREATE UNIQUE INDEX "standings_season_id_team_id_key" ON "standings"("season_id", "team_id");

-- CreateIndex
CREATE INDEX "search_cache_expires_at_idx" ON "search_cache"("expires_at");

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_players" ADD CONSTRAINT "favorite_players_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_players" ADD CONSTRAINT "favorite_players_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_teams" ADD CONSTRAINT "favorite_teams_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_teams" ADD CONSTRAINT "favorite_teams_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_league_id_fkey" FOREIGN KEY ("league_id") REFERENCES "leagues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "players" ADD CONSTRAINT "players_league_id_fkey" FOREIGN KEY ("league_id") REFERENCES "leagues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "players" ADD CONSTRAINT "players_current_team_id_fkey" FOREIGN KEY ("current_team_id") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seasons" ADD CONSTRAINT "seasons_league_id_fkey" FOREIGN KEY ("league_id") REFERENCES "leagues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_league_id_fkey" FOREIGN KEY ("league_id") REFERENCES "leagues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_home_team_id_fkey" FOREIGN KEY ("home_team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_away_team_id_fkey" FOREIGN KEY ("away_team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_game_logs" ADD CONSTRAINT "player_game_logs_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_game_logs" ADD CONSTRAINT "player_game_logs_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_game_logs" ADD CONSTRAINT "player_game_logs_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_game_logs" ADD CONSTRAINT "player_game_logs_opponent_id_fkey" FOREIGN KEY ("opponent_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_game_logs" ADD CONSTRAINT "team_game_logs_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_game_logs" ADD CONSTRAINT "team_game_logs_opponent_id_fkey" FOREIGN KEY ("opponent_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_game_logs" ADD CONSTRAINT "team_game_logs_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_game_logs" ADD CONSTRAINT "team_game_logs_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_season_averages" ADD CONSTRAINT "player_season_averages_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_season_averages" ADD CONSTRAINT "player_season_averages_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_season_averages" ADD CONSTRAINT "player_season_averages_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_career_stats" ADD CONSTRAINT "player_career_stats_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "standings" ADD CONSTRAINT "standings_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "standings" ADD CONSTRAINT "standings_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
