-- Seed Data: Head Office + Kanpur, Gorakhpur, Delhi, Banaras + Raisin SKUs
INSERT INTO public.branches (code, name, city, gstin, is_head_office) VALUES
('HO', 'Head Office (Central Hub)', 'Delhi', '07AABCU9603R1ZM', true),
('KNP', 'Kanpur Branch', 'Kanpur', '09AABCU9603R1Z1', false),
('GKP', 'Gorakhpur Branch', 'Gorakhpur', '09AABCU9603R1Z2', false),
('DEL', 'Delhi Khari Baoli Branch', 'Delhi', '07AABCU9603R1Z3', false),
('BNS', 'Banaras Branch', 'Varanasi', '09AABCU9603R1Z4', false);

INSERT INTO public.products (sku, name, grade, weight_per_box_kg, hsn_code, gst_rate, default_rate_per_box) VALUES
('KSM-GRN-A', 'Green Kishmish (Sangli A-Grade)', 'A+', 15.00, '08062010', 5.00, 4200.00),
('KSM-GLD-A', 'Golden Raisin (Premium)', 'A', 15.00, '08062010', 5.00, 4650.00),
('KSM-BLK-S', 'Black Seedless Raisin', 'S', 10.00, '08062010', 5.00, 3100.00),
('MUN-AFG-1', 'Afghani Munakka (Big)', 'Premium', 10.00, '08062090', 5.00, 5400.00);
