CREATE TABLE shipments (
  order_id TEXT PRIMARY KEY REFERENCES orders(id),
  carrier TEXT NOT NULL,
  reference TEXT NOT NULL,
  dispatched_at TEXT,
  delivered_at TEXT
);
-- Archive records only supply a tracking reference. Missing timestamps stay unknown.
INSERT INTO shipments(order_id,carrier,reference) SELECT id,'',tracking FROM orders WHERE status IN ('dispatched','delivered');
CREATE TRIGGER shipment_dispatch AFTER UPDATE OF status ON orders WHEN NEW.status='dispatched' AND OLD.status='confirmed' BEGIN
  INSERT INTO shipments(order_id,carrier,reference,dispatched_at) VALUES(NEW.id,'',NEW.tracking,CURRENT_TIMESTAMP);
END;
CREATE TRIGGER shipment_delivery AFTER UPDATE OF status ON orders WHEN NEW.status='delivered' AND OLD.status='dispatched' BEGIN
  UPDATE shipments SET delivered_at=CURRENT_TIMESTAMP WHERE order_id=NEW.id;
END;

CREATE TABLE shipment_issues (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES shipments(order_id),
  item_id TEXT NOT NULL REFERENCES order_items(id),
  quantity INTEGER NOT NULL CHECK(quantity>0),
  description TEXT NOT NULL,
  replacement_id TEXT UNIQUE REFERENCES orders(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX shipment_issues_order ON shipment_issues(order_id);
CREATE TRIGGER shipment_issue_guard BEFORE INSERT ON shipment_issues
WHEN NOT EXISTS(SELECT 1 FROM order_items WHERE id=NEW.item_id AND order_id=NEW.order_id
  AND quantity >= NEW.quantity+COALESCE((SELECT SUM(quantity) FROM shipment_issues WHERE item_id=NEW.item_id),0))
BEGIN SELECT RAISE(ABORT,'Damaged quantity exceeds unreported shipped pieces'); END;
CREATE TRIGGER link_replacement_once BEFORE UPDATE OF replacement_id ON shipment_issues WHEN OLD.replacement_id IS NOT NULL
BEGIN SELECT RAISE(ABORT,'Replacement already created for this damage report'); END;
CREATE TABLE order_transitions (
  id INTEGER PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  status TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX transitions_order ON order_transitions(order_id);
INSERT INTO order_transitions(order_id,status,created_at) SELECT id,'draft',created_at FROM orders;
CREATE TRIGGER record_draft AFTER INSERT ON orders BEGIN
  INSERT INTO order_transitions(order_id,status) VALUES(NEW.id,'draft');
END;
CREATE TRIGGER record_transition AFTER UPDATE OF status ON orders WHEN NEW.status<>OLD.status BEGIN
  INSERT INTO order_transitions(order_id,status) VALUES(NEW.id,NEW.status);
END;
CREATE TRIGGER replacement_price_guard BEFORE UPDATE OF revision ON orders
WHEN EXISTS(SELECT 1 FROM shipment_issues WHERE replacement_id=NEW.id)
BEGIN SELECT RAISE(ABORT,'Replacement terms are fixed by the damage report'); END;
