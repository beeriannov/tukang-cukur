-- ==========================================================
-- 002: Hardening RPC + auto-provision pemain baru + sinkron katalog
-- Jalankan SETELAH 001_init_schema.sql, lalu jalankan seed.sql (idempotent).
-- ==========================================================

-- 1) Kunci fungsi ekonomi: hanya service_role (dipanggil dari API route server).
REVOKE ALL ON FUNCTION complete_haircut_service(UUID, UUID, TEXT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION complete_haircut_service(UUID, UUID, TEXT, INT) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION complete_haircut_service(UUID, UUID, TEXT, INT) TO service_role;

-- 2) Auto-provision: saat user baru signup, buat profil + wallet + stats + settings.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_base TEXT;
  v_username TEXT;
BEGIN
  v_base := COALESCE(NULLIF(NEW.raw_user_meta_data->>'username', ''), split_part(COALESCE(NEW.email, 'barber'), '@', 1));
  v_base := regexp_replace(lower(v_base), '[^a-z0-9_]', '', 'g');
  IF v_base = '' THEN v_base := 'barber'; END IF;
  -- suffix dari UUID menjamin username unik
  v_username := left(v_base, 20) || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6);

  INSERT INTO profiles (id, username, character_name)
  VALUES (NEW.id, v_username, COALESCE(NULLIF(NEW.raw_user_meta_data->>'character_name', ''), 'Pemula Barber'))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO player_stats (player_id) VALUES (NEW.id) ON CONFLICT (player_id) DO NOTHING;
  INSERT INTO player_wallets (player_id) VALUES (NEW.id) ON CONFLICT (player_id) DO NOTHING;
  INSERT INTO game_settings (player_id) VALUES (NEW.id) ON CONFLICT (player_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3) Backfill: user lama yang daftar sebelum trigger ada.
INSERT INTO profiles (id, username, character_name)
SELECT u.id,
       left(COALESCE(NULLIF(regexp_replace(lower(split_part(COALESCE(u.email, 'barber'), '@', 1)), '[^a-z0-9_]', '', 'g'), ''), 'barber'), 20)
         || '_' || substr(replace(u.id::text, '-', ''), 1, 6),
       'Pemula Barber'
FROM auth.users u
ON CONFLICT (id) DO NOTHING;
INSERT INTO player_stats (player_id) SELECT id FROM profiles ON CONFLICT (player_id) DO NOTHING;
INSERT INTO player_wallets (player_id) SELECT id FROM profiles ON CONFLICT (player_id) DO NOTHING;
INSERT INTO game_settings (player_id) SELECT id FROM profiles ON CONFLICT (player_id) DO NOTHING;

-- 4) Rapikan katalog misi lama yang tidak ada di client (aman: hanya jika belum dipakai).
DELETE FROM catalog_missions
WHERE slug IN ('weekly-hire-1', 'career-master', 'biz-2nd-branch')
  AND NOT EXISTS (SELECT 1 FROM player_missions pm WHERE pm.mission_id = catalog_missions.id);

-- 5) RPC versi aman: validasi cabang milik pemain, anti-spam, wallet/stats wajib ada,
--    rumus selaras katalog (tip 25%/10%, XP min 12, reputasi 80+/60+/<60).
CREATE OR REPLACE FUNCTION complete_haircut_service(
  p_player_id UUID,
  p_branch_id UUID,
  p_service_slug TEXT,
  p_haircut_score INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  IF p_player_id IS NULL OR p_branch_id IS NULL THEN
    RAISE EXCEPTION 'Parameter tidak lengkap';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM business_branches
    WHERE id = p_branch_id AND player_id = p_player_id AND is_active
  ) THEN
    RAISE EXCEPTION 'Cabang tidak valid untuk pemain ini';
  END IF;

  -- Anti-spam: minimal 3 detik antar layanan per pemain
  IF EXISTS (
    SELECT 1 FROM customer_visits
    WHERE player_id = p_player_id AND visited_at > NOW() - INTERVAL '3 seconds'
  ) THEN
    RAISE EXCEPTION 'Terlalu cepat, coba lagi sebentar';
  END IF;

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
  v_xp := GREATEST(12, ROUND(v_service.xp_reward * (0.5 + (v_score::NUMERIC / 100.0))));
  v_rep := CASE
    WHEN v_score >= 80 THEN v_service.reputation_reward
    WHEN v_score >= 60 THEN 1
    ELSE -1
  END;

  UPDATE player_wallets
  SET balance = balance + v_total_paid,
      daily_revenue = daily_revenue + v_total_paid,
      updated_at = NOW()
  WHERE player_id = p_player_id
  RETURNING balance INTO v_new_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet pemain belum dibuat';
  END IF;

  UPDATE player_stats
  SET xp = xp + v_xp,
      reputation = GREATEST(0, reputation + v_rep),
      total_customers_served = total_customers_served + 1,
      total_revenue = total_revenue + v_total_paid,
      level = LEAST(10, 1 + FLOOR((xp + v_xp) / 500)::INT),
      updated_at = NOW()
  WHERE player_id = p_player_id
  RETURNING xp, level INTO v_new_xp, v_new_level;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Stats pemain belum dibuat';
  END IF;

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

-- CREATE OR REPLACE mempertahankan grant lama, tapi pastikan ulang agar eksplisit.
REVOKE ALL ON FUNCTION complete_haircut_service(UUID, UUID, TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION complete_haircut_service(UUID, UUID, TEXT, INT) TO service_role;
