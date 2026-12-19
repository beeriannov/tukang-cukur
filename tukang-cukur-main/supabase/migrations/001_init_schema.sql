CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==========================================
-- A. CATALOG / MASTER DATA (Read-only for players)
-- ==========================================
CREATE TABLE IF NOT EXISTS catalog_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  price BIGINT NOT NULL,
  duration_seconds INT NOT NULL,
  difficulty INT NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  required_level INT NOT NULL DEFAULT 1,
  xp_reward INT NOT NULL,
  reputation_reward INT NOT NULL
);

CREATE TABLE IF NOT EXISTS catalog_upgrades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  cost BIGINT NOT NULL,
  shop_tier INT NOT NULL DEFAULT 1,
  reputation_bonus INT NOT NULL DEFAULT 0,
  service_speed_bonus NUMERIC(5,2) NOT NULL DEFAULT 0,
  required_level INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS catalog_missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  mission_type TEXT NOT NULL,
  target_value INT NOT NULL,
  reward_cash BIGINT NOT NULL DEFAULT 0,
  reward_xp INT NOT NULL DEFAULT 0,
  required_level INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS catalog_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  reward_cash BIGINT NOT NULL DEFAULT 0,
  rarity TEXT NOT NULL DEFAULT 'common'
);

-- ==========================================
-- B. PLAYER & CORE TABLES (15 Tabel Utama)
-- ==========================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  character_name TEXT NOT NULL,
  hair_style TEXT NOT NULL DEFAULT 'basic_short',
  hair_color TEXT NOT NULL DEFAULT '#1f1f1f',
  outfit_style TEXT NOT NULL DEFAULT 'apron_black',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_stats (
  player_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  level INT NOT NULL DEFAULT 1,
  xp INT NOT NULL DEFAULT 0,
  reputation INT NOT NULL DEFAULT 0,
  total_customers_served INT NOT NULL DEFAULT 0,
  total_revenue BIGINT NOT NULL DEFAULT 0,
  career_title TEXT NOT NULL DEFAULT 'Beginner Barber',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_wallets (
  player_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  balance BIGINT NOT NULL DEFAULT 5000000 CHECK (balance >= 0),
  daily_revenue BIGINT NOT NULL DEFAULT 0,
  daily_expense BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand_level INT NOT NULL DEFAULT 1,
  total_branches INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  city TEXT NOT NULL DEFAULT 'Bekasi',
  branch_name TEXT NOT NULL,
  shop_tier INT NOT NULL DEFAULT 1,
  rent_per_month BIGINT NOT NULL DEFAULT 1500000,
  chair_count INT NOT NULL DEFAULT 1,
  competition_level INT NOT NULL DEFAULT 2,
  buying_power NUMERIC(5,2) NOT NULL DEFAULT 1.0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS upgrades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES business_branches(id) ON DELETE CASCADE,
  upgrade_id UUID NOT NULL REFERENCES catalog_upgrades(id),
  installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (branch_id, upgrade_id)
);

CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES business_branches(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  skill INT NOT NULL DEFAULT 20,
  speed INT NOT NULL DEFAULT 20,
  salary_per_month BIGINT NOT NULL,
  job_satisfaction INT NOT NULL DEFAULT 80,
  hired_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'regular',
  preferred_service_slug TEXT NOT NULL,
  budget BIGINT NOT NULL,
  patience INT NOT NULL DEFAULT 100,
  loyalty INT NOT NULL DEFAULT 0,
  visit_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES business_branches(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  service_id UUID NOT NULL REFERENCES catalog_services(id),
  haircut_score INT NOT NULL CHECK (haircut_score BETWEEN 0 AND 100),
  rating NUMERIC(2,1) NOT NULL CHECK (rating BETWEEN 1.0 AND 5.0),
  amount_paid BIGINT NOT NULL,
  xp_earned INT NOT NULL,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES business_branches(id) ON DELETE SET NULL,
  tx_type TEXT NOT NULL,
  category TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount >= 0),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_slug TEXT NOT NULL,
  item_name TEXT NOT NULL,
  item_type TEXT NOT NULL,
  rarity TEXT NOT NULL DEFAULT 'common',
  quantity INT NOT NULL DEFAULT 1,
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES catalog_achievements(id),
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS player_missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mission_id UUID NOT NULL REFERENCES catalog_missions(id),
  progress INT NOT NULL DEFAULT 0,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  is_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, mission_id)
);

CREATE TABLE IF NOT EXISTS game_settings (
  player_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  graphics_quality TEXT NOT NULL DEFAULT 'medium',
  language TEXT NOT NULL DEFAULT 'id',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_saves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  slot_name TEXT NOT NULL DEFAULT 'autosave',
  in_game_day INT NOT NULL DEFAULT 1,
  time_of_day TEXT NOT NULL DEFAULT 'morning',
  active_event TEXT,
  state_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, slot_name)
);

-- ==========================================
-- C. ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE catalog_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_upgrades ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Catalog services readable" ON catalog_services FOR SELECT USING (true);
CREATE POLICY "Catalog upgrades readable" ON catalog_upgrades FOR SELECT USING (true);
CREATE POLICY "Catalog missions readable" ON catalog_missions FOR SELECT USING (true);
CREATE POLICY "Catalog achievements readable" ON catalog_achievements FOR SELECT USING (true);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE upgrades ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_saves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own profile" ON profiles FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Own stats" ON player_stats FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own wallet" ON player_wallets FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own businesses" ON businesses FOR ALL USING (auth.uid() = player_id) WITH CHECK (auth.uid() = player_id);
CREATE POLICY "Own branches" ON business_branches FOR ALL USING (auth.uid() = player_id) WITH CHECK (auth.uid() = player_id);
CREATE POLICY "Own upgrades" ON upgrades FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own employees" ON employees FOR ALL USING (auth.uid() = player_id) WITH CHECK (auth.uid() = player_id);
CREATE POLICY "Own customers" ON customers FOR ALL USING (auth.uid() = player_id) WITH CHECK (auth.uid() = player_id);
CREATE POLICY "Own visits" ON customer_visits FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own transactions" ON transactions FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own inventory" ON player_inventory FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own achievements" ON player_achievements FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own missions" ON player_missions FOR SELECT USING (auth.uid() = player_id);
CREATE POLICY "Own settings" ON game_settings FOR ALL USING (auth.uid() = player_id) WITH CHECK (auth.uid() = player_id);
CREATE POLICY "Own saves" ON game_saves FOR ALL USING (auth.uid() = player_id) WITH CHECK (auth.uid() = player_id);

-- ==========================================
-- D. SERVER-SIDE ATOMIC RPC (Anti-Cheat Economy)
-- ==========================================
CREATE OR REPLACE FUNCTION complete_haircut_service(
  p_player_id UUID,
  p_branch_id UUID,
  p_service_slug TEXT,
  p_haircut_score INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_service RECORD;
  v_score INT;
  v_rating NUMERIC(2,1);
  v_tip BIGINT;
  v_total_paid BIGINT;
  v_xp INT;
  v_rep INT;
  v_new_balance BIGINT;
  v_new_xp INT;
  v_new_level INT;
BEGIN
  SELECT * INTO v_service FROM catalog_services WHERE slug = p_service_slug;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Layanan tidak ditemukan: %', p_service_slug;
  END IF;

  v_score := LEAST(100, GREATEST(0, p_haircut_score));
  v_rating := ROUND((1.0 + (v_score::NUMERIC / 100.0) * 4.0)::NUMERIC, 1);

  v_tip := CASE
    WHEN v_score >= 90 THEN ROUND(v_service.price * 0.25)
    WHEN v_score >= 75 THEN ROUND(v_service.price * 0.10)
    ELSE 0
  END;

  v_total_paid := v_service.price + v_tip;
  v_xp := GREATEST(10, ROUND(v_service.xp_reward * (0.5 + (v_score::NUMERIC / 100.0))));
  v_rep := CASE WHEN v_score >= 80 THEN v_service.reputation_reward ELSE 1 END;

  UPDATE player_wallets
  SET balance = balance + v_total_paid,
      daily_revenue = daily_revenue + v_total_paid,
      updated_at = NOW()
  WHERE player_id = p_player_id
  RETURNING balance INTO v_new_balance;

  UPDATE player_stats
  SET xp = xp + v_xp,
      reputation = reputation + v_rep,
      total_customers_served = total_customers_served + 1,
      total_revenue = total_revenue + v_total_paid,
      level = LEAST(10, 1 + FLOOR((xp + v_xp) / 500)::INT),
      updated_at = NOW()
  WHERE player_id = p_player_id
  RETURNING xp, level INTO v_new_xp, v_new_level;

  INSERT INTO customer_visits (player_id, branch_id, service_id, haircut_score, rating, amount_paid, xp_earned)
  VALUES (p_player_id, p_branch_id, v_service.id, v_score, v_rating, v_total_paid, v_xp);

  INSERT INTO transactions (player_id, branch_id, tx_type, category, amount, description)
  VALUES (p_player_id, p_branch_id, 'income', 'haircut', v_total_paid, v_service.name || ' (Skor ' || v_score || ')');

  RETURN jsonb_build_object(
    'balance', v_new_balance,
    'xp', v_new_xp,
    'level', v_new_level,
    'amount_paid', v_total_paid,
    'tip', v_tip,
    'rating', v_rating,
    'reputation_added', v_rep
  );
END;
$$;
