-- recipe photo gallery: order of the dish photos (the first one is the cover)
ALTER TABLE photos ADD COLUMN sort int NOT NULL DEFAULT 0;
CREATE INDEX photos_recipe ON photos (recipe_id, sort);
