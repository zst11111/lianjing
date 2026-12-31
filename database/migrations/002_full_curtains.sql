-- Existing catalogue covers and supporting photographs remain intact.
ALTER TABLE lianjing_products
  ADD COLUMN IF NOT EXISTS opened text,
  ADD COLUMN IF NOT EXISTS half text,
  ADD COLUMN IF NOT EXISTS closed text,
  ADD COLUMN IF NOT EXISTS framing text;
