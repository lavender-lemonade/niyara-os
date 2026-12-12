CREATE TABLE workflow_templates (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  version INTEGER NOT NULL CHECK(version > 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(product_id, version)
);
CREATE TABLE workflow_steps (
  template_id TEXT NOT NULL REFERENCES workflow_templates(id),
  position INTEGER NOT NULL CHECK(position >= 0),
  name TEXT NOT NULL,
  estimate_minutes INTEGER NOT NULL CHECK(estimate_minutes >= 0),
  wait_minutes INTEGER NOT NULL CHECK(wait_minutes >= 0),
  PRIMARY KEY(template_id, position)
);
CREATE TABLE product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  name TEXT NOT NULL COLLATE NOCASE,
  sku TEXT NOT NULL UNIQUE COLLATE NOCASE,
  price INTEGER NOT NULL CHECK(price >= 0),
  UNIQUE(product_id, name)
);
ALTER TABLE orders ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE order_items ADD COLUMN variant_id TEXT REFERENCES product_variants(id);
ALTER TABLE order_items ADD COLUMN variant_name TEXT NOT NULL DEFAULT '';
ALTER TABLE order_items ADD COLUMN sku TEXT NOT NULL DEFAULT '';
ALTER TABLE order_items ADD COLUMN template_id TEXT REFERENCES workflow_templates(id);
ALTER TABLE stages ADD COLUMN estimate_minutes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE stages ADD COLUMN wait_minutes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE stages ADD COLUMN started_at TEXT;
ALTER TABLE stages ADD COLUMN completed_by TEXT;
ALTER TABLE audit_logs ADD COLUMN request_hash TEXT;

CREATE TRIGGER draft_revision_guard BEFORE UPDATE OF revision ON orders
WHEN OLD.status <> 'draft' OR NEW.revision <> OLD.revision + 1
BEGIN SELECT RAISE(ABORT, 'Draft changed. Refresh before editing'); END;

CREATE TRIGGER draft_payment_guard AFTER UPDATE OF revision ON orders
WHEN EXISTS(SELECT 1 FROM order_totals WHERE id=NEW.id AND total < paid)
BEGIN SELECT RAISE(ABORT, 'Order total is below payments received'); END;

CREATE TRIGGER status_repeat_guard BEFORE UPDATE OF status ON orders
WHEN OLD.status = NEW.status
BEGIN SELECT RAISE(ABORT, 'Order already in this status'); END;

CREATE TRIGGER start_stage_guard BEFORE UPDATE OF started_at ON stages
WHEN OLD.started_at IS NOT NULL OR OLD.status <> 'pending'
 OR (SELECT o.status FROM orders o JOIN order_items i ON i.order_id=o.id WHERE i.id=OLD.item_id) <> 'confirmed'
 OR EXISTS(SELECT 1 FROM stages WHERE item_id=OLD.item_id AND position<OLD.position AND status<>'done')
BEGIN SELECT RAISE(ABORT, 'Start the next pending stage on a confirmed order'); END;

CREATE TRIGGER complete_stage_guard BEFORE UPDATE OF status ON stages
WHEN OLD.status='done' OR (OLD.wait_minutes>0 AND
 (OLD.started_at IS NULL OR unixepoch() < unixepoch(OLD.started_at) + OLD.wait_minutes * 60))
BEGIN SELECT RAISE(ABORT, 'Stage already complete or waiting period unfinished'); END;

CREATE TRIGGER settle_once BEFORE UPDATE OF actual_quantity ON reservations
WHEN OLD.status <> 'active'
BEGIN SELECT RAISE(ABORT, 'Reservation already settled'); END;

CREATE TRIGGER template_version_guard BEFORE INSERT ON workflow_templates
WHEN NEW.version <> 1 + COALESCE((SELECT MAX(version) FROM workflow_templates WHERE product_id=NEW.product_id),0)
BEGIN SELECT RAISE(ABORT, 'Template changed. Refresh before saving'); END;

CREATE TRIGGER paid_customer_guard BEFORE UPDATE OF customer_id ON orders
WHEN OLD.customer_id <> NEW.customer_id AND EXISTS(SELECT 1 FROM payments WHERE order_id=OLD.id)
BEGIN SELECT RAISE(ABORT, 'A payment already belongs to this customer'); END;

CREATE TRIGGER variant_sku_guard BEFORE INSERT ON product_variants
WHEN EXISTS(SELECT 1 FROM products WHERE sku=NEW.sku COLLATE NOCASE)
BEGIN SELECT RAISE(ABORT, 'SKU already in use'); END;

CREATE TRIGGER product_sku_guard BEFORE INSERT ON products
WHEN EXISTS(SELECT 1 FROM product_variants WHERE sku=NEW.sku COLLATE NOCASE)
 OR EXISTS(SELECT 1 FROM products WHERE sku=NEW.sku COLLATE NOCASE)
BEGIN SELECT RAISE(ABORT, 'SKU already in use'); END;
