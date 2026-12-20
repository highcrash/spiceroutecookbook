-- cached per-serving numbers for cards, search filters and sorting
ALTER TABLE recipes ADD COLUMN kcal_serving real;
ALTER TABLE recipes ADD COLUMN protein_serving real;
ALTER TABLE recipes ADD COLUMN cost_serving real;
ALTER TABLE recipes ADD COLUMN cooked_count int NOT NULL DEFAULT 0;
