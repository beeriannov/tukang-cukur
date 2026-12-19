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
('beard-trim', 'Beard Trim', 25000, 10, 2, 2, 25, 3),
('textured-crop', 'Textured Crop', 50000, 20, 2, 2, 45, 4),
('comma-hair', 'Comma Hair', 55000, 22, 3, 3, 55, 6),
('slick-back', 'Slick Back', 60000, 24, 4, 4, 65, 7)
ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, price=EXCLUDED.price, duration_seconds=EXCLUDED.duration_seconds, difficulty=EXCLUDED.difficulty, required_level=EXCLUDED.required_level, xp_reward=EXCLUDED.xp_reward, reputation_reward=EXCLUDED.reputation_reward;

INSERT INTO catalog_upgrades (slug, name, category, cost, shop_tier, reputation_bonus, service_speed_bonus, required_level) VALUES
('chair-classic', 'Kursi Barber Klasik', 'chair', 1500000, 1, 5, 0.10, 1),
('mirror-led', 'Cermin LED Minimalis', 'mirror', 800000, 1, 8, 0.05, 1),
('ac-1pk', 'AC Split 1 PK', 'ac', 3200000, 2, 15, 0.15, 2),
('sofa-leather', 'Sofa Tunggu Kulit', 'sofa', 2500000, 2, 12, 0.05, 2),
('clipper-pro', 'Clipper Cordless Pro', 'tool', 1200000, 2, 10, 0.25, 2)
ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, category=EXCLUDED.category, cost=EXCLUDED.cost, shop_tier=EXCLUDED.shop_tier, reputation_bonus=EXCLUDED.reputation_bonus, service_speed_bonus=EXCLUDED.service_speed_bonus, required_level=EXCLUDED.required_level;

INSERT INTO catalog_missions (slug, title, mission_type, target_value, reward_cash, reward_xp, required_level) VALUES
('daily-10-cust', 'Layani 10 Pelanggan', 'daily', 10, 150000, 100, 1),
('daily-5-good', 'Dapatkan 5 Rating Bagus (80+)', 'daily', 5, 100000, 80, 1),
('daily-500k', 'Kumpulkan Omzet Rp500.000', 'daily', 500000, 200000, 120, 1),
('weekly-25-cust', 'Target Mingguan: 25 Pelanggan', 'weekly', 25, 550000, 300, 1),
('hire-first', 'Rekrut Karyawan Pertama', 'milestone', 1, 400000, 200, 1),
('weekly-branch', 'Miliki 2 Cabang', 'milestone', 2, 1200000, 450, 1)
ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, mission_type=EXCLUDED.mission_type, target_value=EXCLUDED.target_value, reward_cash=EXCLUDED.reward_cash, reward_xp=EXCLUDED.reward_xp, required_level=EXCLUDED.required_level;

INSERT INTO catalog_achievements (slug, title, description, reward_cash, rarity) VALUES
('first-customer', 'First Customer', 'Layani pelanggan pertamamu.', 50000, 'common'),
('perfect-haircut', 'Perfect Haircut', 'Raih skor cukuran 95 atau lebih.', 150000, 'rare'),
('first-employee', 'First Employee', 'Rekrut karyawan pertamamu.', 250000, 'common'),
('first-branch', 'First Expansion', 'Buka cabang kedua di luar Bekasi.', 1000000, 'rare'),
('first-million', 'Millionaire Barber', 'Kumpulkan saldo Rp10.000.000.', 500000, 'common'),
('100-happy', '100 Happy Customers', 'Layani 100 pelanggan dengan rating >= 4.0.', 1000000, 'epic'),
('barber-legend', 'Barber Legend', 'Capai level 10 Barber Empire CEO.', 10000000, 'legendary')
ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, description=EXCLUDED.description, reward_cash=EXCLUDED.reward_cash, rarity=EXCLUDED.rarity;
