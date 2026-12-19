INSERT INTO catalog_services (slug, name, price, duration_seconds, difficulty, required_level, xp_reward, reputation_reward) VALUES
('basic-haircut', 'Basic Haircut', 30000, 12, 1, 1, 25, 2),
('buzz-cut', 'Buzz Cut', 25000, 10, 1, 1, 20, 2),
('low-fade', 'Low Fade', 45000, 18, 2, 2, 40, 4),
('mid-fade', 'Mid Fade', 45000, 18, 2, 2, 40, 4),
('high-fade', 'High Fade', 50000, 20, 3, 3, 50, 5),
('taper-fade', 'Taper Fade', 55000, 22, 3, 3, 55, 6),
('skin-fade', 'Skin Fade', 60000, 24, 4, 4, 70, 8),
('french-crop', 'French Crop', 55000, 20, 3, 3, 55, 6),
('pompadour', 'Pompadour', 65000, 25, 4, 5, 80, 9),
('undercut', 'Undercut', 50000, 20, 3, 3, 50, 5),
('hair-styling', 'Hair Styling', 25000, 8, 1, 1, 20, 2),
('hair-wash', 'Hair Wash', 20000, 8, 1, 1, 15, 2),
('hair-coloring', 'Hair Coloring', 150000, 35, 5, 6, 120, 15),
('beard-trim', 'Beard Trim', 25000, 10, 2, 2, 25, 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO catalog_upgrades (slug, name, category, cost, shop_tier, reputation_bonus, service_speed_bonus, required_level) VALUES
('chair-classic', 'Kursi Barber Klasik', 'chair', 1500000, 1, 5, 0.10, 1),
('mirror-led', 'Cermin LED Minimalis', 'mirror', 800000, 1, 8, 0.05, 1),
('ac-1pk', 'AC Split 1 PK', 'ac', 3200000, 2, 15, 0.15, 2),
('sofa-leather', 'Sofa Tunggu Kulit', 'sofa', 2500000, 2, 12, 0.05, 2),
('clipper-pro', 'Clipper Cordless Pro', 'tool', 1200000, 2, 10, 0.25, 2)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO catalog_missions (slug, title, mission_type, target_value, reward_cash, reward_xp, required_level) VALUES
('daily-10-cust', 'Layani 10 Pelanggan', 'daily', 10, 150000, 100, 1),
('daily-5-good', 'Dapatkan 5 Rating Bagus', 'daily', 5, 100000, 80, 1),
('daily-500k', 'Hasilkan Rp500.000', 'daily', 500000, 200000, 120, 1),
('weekly-hire-1', 'Rekrut 1 Karyawan', 'weekly', 1, 500000, 250, 3),
('career-master', 'Capai Master Barber (Lv.6)', 'career', 6, 3000000, 1000, 5),
('biz-2nd-branch', 'Buka Cabang Kedua', 'business', 2, 5000000, 2000, 7)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO catalog_achievements (slug, title, description, reward_cash, rarity) VALUES
('first-customer', 'First Customer', 'Layani pelanggan pertamamu.', 50000, 'common'),
('first-million', 'First Million', 'Kumpulkan omzet pertama Rp1.000.000.', 200000, 'common'),
('perfect-haircut', 'Perfect Haircut', 'Raih skor cukuran 95+.', 150000, 'rare'),
('100-happy', '100 Happy Customers', 'Layani 100 pelanggan dengan rating >= 4.0.', 1000000, 'epic'),
('barber-legend', 'Barber Legend', 'Capai level 10 Barber Empire CEO.', 10000000, 'legendary')
ON CONFLICT (slug) DO NOTHING;
