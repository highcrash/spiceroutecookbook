-- Spice Route schema v1 (SRD §10.2)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE users (
  id          bigserial PRIMARY KEY,
  username    text NOT NULL UNIQUE,
  name        text NOT NULL,
  role        text NOT NULL DEFAULT 'cook' CHECK (role IN ('admin', 'cook')),
  pass_hash   text NOT NULL,
  disabled    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id          text PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL,
  ip          text,
  ua          text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_attempts (
  ip          text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  ok          boolean NOT NULL
);
CREATE INDEX login_attempts_ip ON login_attempts (ip, at);

-- shared lists
CREATE TABLE labels   (id bigserial PRIMARY KEY, name text NOT NULL UNIQUE, sort int NOT NULL DEFAULT 0);
CREATE TABLE cuisines (id bigserial PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE sources  (id bigserial PRIMARY KEY, name text NOT NULL UNIQUE);

-- ingredients (shared by all users)
CREATE TABLE ingredients (
  id                    text PRIMARY KEY,
  name_en               text NOT NULL,
  name_bn               text,
  name_banglish         text,
  category              text NOT NULL DEFAULT 'other',
  default_prep_unit     text NOT NULL DEFAULT 'g',      -- g | pc | ml | clove | bunch
  piece_weight_g        real,
  g_per_tsp             real,
  g_per_cup             real,
  density               real,                           -- g per ml
  typical_per_serving_g real,
  edible_pct            real NOT NULL DEFAULT 100,
  price_per_base        real,                           -- taka
  price_base            text NOT NULL DEFAULT 'kg',     -- kg | L | pc
  price_source          text,
  price_url             text,
  price_note            text,
  price_at              timestamptz,
  kcal_100g real, protein_100g real, carbs_100g real, fat_100g real, fibre_100g real, sugar_100g real, sodium_mg_100g real, satfat_100g real,
  nutrition_source      text,
  nutrition_ref         text,
  created_by            bigint REFERENCES users(id),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ingredients_name_trgm ON ingredients USING gin (name_en gin_trgm_ops);

CREATE TABLE ingredient_aliases (
  alias_norm    text NOT NULL,
  ingredient_id text NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  source        text NOT NULL DEFAULT 'seed',          -- seed | learned | user
  PRIMARY KEY (alias_norm, ingredient_id)
);
CREATE INDEX ingredient_aliases_alias ON ingredient_aliases (alias_norm);

CREATE TABLE unit_words (
  word_norm text PRIMARY KEY,
  unit      text NOT NULL,
  factor    real NOT NULL DEFAULT 1,
  source    text NOT NULL DEFAULT 'learned'
);

CREATE TABLE products (
  id               bigserial PRIMARY KEY,
  store            text NOT NULL,
  store_product_id text NOT NULL,
  name             text NOT NULL,
  price            real,
  size_qty         real,
  size_unit        text,                               -- g | ml | pc
  url              text,
  image            text,
  in_stock         boolean NOT NULL DEFAULT true,
  seen_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store, store_product_id)
);
CREATE INDEX products_name_trgm ON products USING gin (name gin_trgm_ops);

CREATE TABLE ingredient_products (
  ingredient_id text NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  product_id    bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  score         real NOT NULL DEFAULT 0,
  pinned        boolean NOT NULL DEFAULT false,
  PRIMARY KEY (ingredient_id, product_id)
);

CREATE TABLE price_history (
  id             bigserial PRIMARY KEY,
  ingredient_id  text NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  price_per_base real NOT NULL,
  price_base     text NOT NULL DEFAULT 'kg',
  source         text NOT NULL,                        -- supermarket | purchase | manual
  note           text,
  at             timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX price_history_ing ON price_history (ingredient_id, at);

CREATE TABLE ingredient_links (
  id            bigserial PRIMARY KEY,
  ingredient_id text NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  owner_id      bigint REFERENCES users(id) ON DELETE CASCADE,
  url           text,
  note          text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- photos (private per owner)
CREATE TABLE photos (
  id          bigserial PRIMARY KEY,
  owner_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        text NOT NULL DEFAULT 'dish',            -- dish | scan
  path        text NOT NULL,
  w int, h int,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- recipes (private per owner)
CREATE TABLE recipes (
  id                  bigserial PRIMARY KEY,
  owner_id            bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title               text NOT NULL,
  title_bn            text,
  yield_kind          text NOT NULL DEFAULT 'servings' CHECK (yield_kind IN ('servings', 'quantity')),
  yield_qty           real NOT NULL DEFAULT 4,
  yield_unit          text,                            -- for quantity yields: L, g, ml, pcs
  story               text,
  cuisine_id          bigint REFERENCES cuisines(id),
  source_id           bigint REFERENCES sources(id),
  prep_min            int,
  cook_min            int,
  cover_photo_id      bigint REFERENCES photos(id) ON DELETE SET NULL,
  main_ingredient_ids text[] NOT NULL DEFAULT '{}',
  is_basic            boolean NOT NULL DEFAULT false,
  is_placeholder      boolean NOT NULL DEFAULT false,
  version             int NOT NULL DEFAULT 1,
  search_text         text NOT NULL DEFAULT '',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recipes_owner ON recipes (owner_id);
CREATE INDEX recipes_search_trgm ON recipes USING gin (search_text gin_trgm_ops);

ALTER TABLE photos ADD COLUMN recipe_id bigint REFERENCES recipes(id) ON DELETE SET NULL;
ALTER TABLE photos ADD COLUMN import_id bigint;

CREATE TABLE recipe_labels (recipe_id bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE, label_id bigint NOT NULL REFERENCES labels(id) ON DELETE CASCADE, PRIMARY KEY (recipe_id, label_id));
CREATE TABLE recipe_groups (id bigserial PRIMARY KEY, recipe_id bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE, title text NOT NULL, sort int NOT NULL DEFAULT 0);
CREATE TABLE variant_groups (id bigserial PRIMARY KEY, recipe_id bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE, name text NOT NULL);
CREATE TABLE variant_options (id bigserial PRIMARY KEY, group_id bigint NOT NULL REFERENCES variant_groups(id) ON DELETE CASCADE, name text NOT NULL, is_default boolean NOT NULL DEFAULT false);

CREATE TABLE recipe_lines (
  id                bigserial PRIMARY KEY,
  recipe_id         bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  group_id          bigint REFERENCES recipe_groups(id) ON DELETE SET NULL,
  variant_option_id bigint REFERENCES variant_options(id) ON DELETE CASCADE,
  sort              int NOT NULL DEFAULT 0,
  raw               text NOT NULL DEFAULT '',
  ingredient_id     text REFERENCES ingredients(id) ON DELETE SET NULL,
  sub_recipe_id     bigint REFERENCES recipes(id) ON DELETE SET NULL,
  name              text,                              -- display name when not linked
  qty_lo            real,
  qty_hi            real,
  unit              text,
  grams_lo          real,
  grams_hi          real,
  kind              text NOT NULL DEFAULT 'exact' CHECK (kind IN ('exact', 'to_taste', 'as_needed', 'optional', 'ratio')),
  ratio_pct         real,
  prep              text,
  note              text,
  est_grams         real,
  absorb_pct        real
);
CREATE INDEX recipe_lines_recipe ON recipe_lines (recipe_id);
CREATE INDEX recipe_lines_ing ON recipe_lines (ingredient_id);

CREATE TABLE recipe_steps (
  id                bigserial PRIMARY KEY,
  recipe_id         bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  variant_option_id bigint REFERENCES variant_options(id) ON DELETE CASCADE,
  sort              int NOT NULL DEFAULT 0,
  text              text NOT NULL,
  timer_sec         int
);

CREATE TABLE recipe_versions (
  id          bigserial PRIMARY KEY,
  recipe_id   bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  version     int NOT NULL,
  snapshot    jsonb NOT NULL,
  summary     text NOT NULL,
  edited_by   bigint REFERENCES users(id),
  at          timestamptz NOT NULL DEFAULT now()
);

-- cooking
CREATE TABLE cook_lists (
  id          bigserial PRIMARY KEY,
  owner_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        text NOT NULL,
  date        date,
  guests      int NOT NULL DEFAULT 4,
  status      text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'shopping', 'cooking', 'done')),
  notes       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE cook_list_items (
  id                 bigserial PRIMARY KEY,
  cook_list_id       bigint NOT NULL REFERENCES cook_lists(id) ON DELETE CASCADE,
  recipe_id          bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  servings           real NOT NULL,
  variant_option_ids bigint[] NOT NULL DEFAULT '{}',
  in_batch           boolean NOT NULL DEFAULT true,
  sort               int NOT NULL DEFAULT 0
);
CREATE TABLE cook_list_pantry (
  cook_list_id  bigint NOT NULL REFERENCES cook_lists(id) ON DELETE CASCADE,
  ingredient_id text NOT NULL,
  PRIMARY KEY (cook_list_id, ingredient_id)
);
CREATE TABLE cook_history (
  id           bigserial PRIMARY KEY,
  owner_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id    bigint NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  cooked_on    date NOT NULL DEFAULT current_date,
  servings     real,
  cook_list_id bigint REFERENCES cook_lists(id) ON DELETE SET NULL,
  photo_id     bigint REFERENCES photos(id) ON DELETE SET NULL
);
CREATE TABLE prep_done (
  cook_list_id bigint NOT NULL REFERENCES cook_lists(id) ON DELETE CASCADE,
  task_key     text NOT NULL,
  PRIMARY KEY (cook_list_id, task_key)
);

CREATE TABLE shopping_lists (
  id            bigserial PRIMARY KEY,
  owner_id      bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          text NOT NULL,
  cook_list_id  bigint REFERENCES cook_lists(id) ON DELETE SET NULL,
  shop_date     date,
  remind        boolean NOT NULL DEFAULT true,
  status        text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
  done_at       timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE shopping_items (
  id             bigserial PRIMARY KEY,
  list_id        bigint NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
  ingredient_id  text REFERENCES ingredients(id) ON DELETE SET NULL,
  text           text NOT NULL,
  qty            real,
  unit           text,
  est_price      real,
  actual_price   real,
  done           boolean NOT NULL DEFAULT false,
  sort           int NOT NULL DEFAULT 0
);

-- imports and AI
CREATE TABLE import_jobs (
  id          bigserial PRIMARY KEY,
  owner_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text        text,
  photo_ids   bigint[] NOT NULL DEFAULT '{}',
  status      text NOT NULL DEFAULT 'pending',       -- pending | reading | ready | failed | saved
  draft       jsonb,
  log         jsonb NOT NULL DEFAULT '[]',
  error       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_connections (
  id              bigserial PRIMARY KEY,
  name            text NOT NULL,
  provider        text NOT NULL CHECK (provider IN ('anthropic', 'openai_compat')),
  base_url        text,
  key_enc         text,
  model           text NOT NULL,
  supports_vision boolean NOT NULL DEFAULT false,
  price_in_per_m  real NOT NULL DEFAULT 0,
  price_out_per_m real NOT NULL DEFAULT 0,
  daily_limit     int,
  enabled         boolean NOT NULL DEFAULT true
);
CREATE TABLE ai_routes (job text NOT NULL, connection_id bigint NOT NULL REFERENCES ai_connections(id) ON DELETE CASCADE, sort int NOT NULL DEFAULT 0, PRIMARY KEY (job, connection_id));
CREATE TABLE ai_usage (
  id            bigserial PRIMARY KEY,
  user_id       bigint REFERENCES users(id) ON DELETE SET NULL,
  job           text NOT NULL,
  connection_id bigint REFERENCES ai_connections(id) ON DELETE SET NULL,
  model         text,
  tokens_in     int NOT NULL DEFAULT 0,
  tokens_out    int NOT NULL DEFAULT 0,
  cost_usd      real NOT NULL DEFAULT 0,
  ok            boolean NOT NULL DEFAULT true,
  error         text,
  at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_usage_at ON ai_usage (at);

CREATE TABLE settings (key text PRIMARY KEY, value jsonb NOT NULL);

CREATE TABLE scrape_runs (
  id          bigserial PRIMARY KEY,
  store       text NOT NULL,
  status      text NOT NULL,
  products    int,
  started_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  log         text
);

CREATE TABLE diaries (
  id          bigserial PRIMARY KEY,
  owner_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  style       text NOT NULL,
  options     jsonb NOT NULL,
  status      text NOT NULL DEFAULT 'pending',
  pages       int,
  progress    text,
  pdf_path    text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
