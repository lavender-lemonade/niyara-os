CREATE TABLE cost_quotes (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  materials INTEGER NOT NULL CHECK(materials>=0),
  wastage_bps INTEGER NOT NULL CHECK(wastage_bps>=0),
  packaging INTEGER NOT NULL CHECK(packaging>=0),
  labour_minutes INTEGER NOT NULL CHECK(labour_minutes>=0),
  hourly_rate INTEGER NOT NULL CHECK(hourly_rate>=0),
  overhead INTEGER NOT NULL CHECK(overhead>=0),
  shipping_subsidy INTEGER NOT NULL CHECK(shipping_subsidy>=0),
  fee_bps INTEGER NOT NULL CHECK(fee_bps>=0),
  margin_bps INTEGER NOT NULL CHECK(margin_bps>=0),
  unit_cost INTEGER NOT NULL CHECK(unit_cost>=0),
  suggested_price INTEGER NOT NULL CHECK(suggested_price>=0),
  estimated_fee INTEGER NOT NULL CHECK(estimated_fee>=0),
  note TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(fee_bps+margin_bps<10000)
);
CREATE INDEX quotes_product ON cost_quotes(product_id,created_at);
CREATE TABLE quote_recipe (
  quote_id TEXT NOT NULL REFERENCES cost_quotes(id),
  material_id TEXT NOT NULL REFERENCES materials(id),
  material_name TEXT NOT NULL,
  unit TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity>0),
  PRIMARY KEY(quote_id,material_id)
);
