CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  order_id TEXT REFERENCES orders(id),
  stage_id TEXT REFERENCES stages(id),
  product_id TEXT REFERENCES products(id),
  object_key TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK(mime_type IN ('image/png','image/jpeg')),
  byte_size INTEGER NOT NULL CHECK(byte_size > 0 AND byte_size <= 2097152),
  caption TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK((order_id IS NOT NULL)+(stage_id IS NOT NULL)+(product_id IS NOT NULL)=1)
);
CREATE INDEX photos_order ON photos(order_id);
CREATE INDEX photos_stage ON photos(stage_id);
CREATE INDEX photos_product ON photos(product_id);
