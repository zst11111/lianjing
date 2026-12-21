CREATE TABLE IF NOT EXISTS lianjing_catalog (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  revision integer NOT NULL CHECK (revision >= 0)
);
INSERT INTO lianjing_catalog (revision) VALUES (0) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS lianjing_products (
  id text PRIMARY KEY,
  name varchar(24) NOT NULL,
  code varchar(30) NOT NULL,
  main text NOT NULL,
  detail text,
  extra text,
  position integer NOT NULL UNIQUE
);
CREATE UNIQUE INDEX IF NOT EXISTS lianjing_product_code
  ON lianjing_products (lower(btrim(code)));

CREATE TABLE IF NOT EXISTS lianjing_photos (
  path text PRIMARY KEY,
  content bytea NOT NULL
);
