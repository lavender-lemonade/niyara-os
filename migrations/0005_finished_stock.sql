ALTER TABLE order_items ADD COLUMN supply TEXT NOT NULL DEFAULT 'make' CHECK(supply IN ('make','stock'));

CREATE TABLE finished_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  variant_id TEXT REFERENCES product_variants(id),
  item_id TEXT REFERENCES order_items(id),
  quantity INTEGER NOT NULL,
  reserved_change INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('adjustment','packaged','allocation','dispatch','release')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(quantity<>0 OR reserved_change<>0),
  UNIQUE(item_id,kind)
);
CREATE INDEX finished_sku ON finished_movements(product_id,variant_id);
CREATE VIEW finished_balances AS
  SELECT product_id,variant_id,SUM(quantity) physical,SUM(reserved_change) reserved,
    SUM(quantity-reserved_change) available
  FROM finished_movements GROUP BY product_id,variant_id;

CREATE TRIGGER finished_balance_guard BEFORE INSERT ON finished_movements BEGIN
  SELECT CASE WHEN NEW.variant_id IS NOT NULL AND NOT EXISTS(
    SELECT 1 FROM product_variants WHERE id=NEW.variant_id AND product_id=NEW.product_id)
    THEN RAISE(ABORT,'Variant does not belong to product') END;
  SELECT CASE WHEN NEW.quantity-NEW.reserved_change+COALESCE((
    SELECT available FROM finished_balances WHERE product_id=NEW.product_id AND variant_id IS NEW.variant_id),0)<0
    THEN RAISE(ABORT,'Insufficient available finished stock') END;
  SELECT CASE WHEN NEW.reserved_change+COALESCE((
    SELECT reserved FROM finished_balances WHERE product_id=NEW.product_id AND variant_id IS NEW.variant_id),0)<0
    THEN RAISE(ABORT,'Finished stock allocation already settled') END;
END;

DROP TRIGGER confirm_reserve;
CREATE TRIGGER confirm_reserve AFTER UPDATE OF status ON orders WHEN NEW.status='confirmed' AND OLD.status='draft' BEGIN
  INSERT INTO reservations(id,order_id,material_id,quantity)
    SELECT NEW.id||':'||r.material_id,NEW.id,r.material_id,SUM(i.quantity*r.quantity)
    FROM order_items i JOIN recipes r ON r.product_id=i.product_id WHERE i.order_id=NEW.id AND i.supply='make' GROUP BY r.material_id;
  INSERT INTO finished_movements(id,product_id,variant_id,item_id,quantity,reserved_change,kind)
    SELECT 'allocate:'||id,product_id,variant_id,id,0,quantity,'allocation' FROM order_items WHERE order_id=NEW.id AND supply='stock';
  INSERT INTO tasks(id,title,due_date,order_id) VALUES('produce:'||NEW.id,'Prepare order '||NEW.number,NEW.dispatch_date,NEW.id);
END;

CREATE TRIGGER package_finished_stock AFTER UPDATE OF status ON stages WHEN NEW.status='done' AND NOT EXISTS(
  SELECT 1 FROM stages WHERE item_id=NEW.item_id AND status<>'done') BEGIN
  INSERT INTO finished_movements(id,product_id,variant_id,item_id,quantity,reserved_change,kind)
    SELECT 'package:'||id,product_id,variant_id,id,quantity,quantity,'packaged' FROM order_items WHERE id=NEW.item_id AND supply='make';
END;

-- Only currently confirmed, fully packaged work can establish an opening order allocation.
INSERT INTO finished_movements(id,product_id,variant_id,item_id,quantity,reserved_change,kind)
SELECT 'package:'||i.id,i.product_id,i.variant_id,i.id,i.quantity,i.quantity,'packaged'
FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.status='confirmed'
  AND EXISTS(SELECT 1 FROM stages WHERE item_id=i.id)
  AND NOT EXISTS(SELECT 1 FROM stages WHERE item_id=i.id AND status<>'done');

CREATE TRIGGER dispatch_finished_stock AFTER UPDATE OF status ON orders WHEN NEW.status='dispatched' AND OLD.status='confirmed' BEGIN
  INSERT INTO finished_movements(id,product_id,variant_id,item_id,quantity,reserved_change,kind)
    SELECT 'dispatch:'||id,product_id,variant_id,id,-quantity,-quantity,'dispatch' FROM order_items WHERE order_id=NEW.id;
END;

CREATE TRIGGER release_finished_stock AFTER UPDATE OF status ON orders WHEN NEW.status='cancelled' AND OLD.status='confirmed' BEGIN
  INSERT INTO finished_movements(id,product_id,variant_id,item_id,quantity,reserved_change,kind)
    SELECT 'release:'||i.id,i.product_id,i.variant_id,i.id,0,-SUM(m.reserved_change),'release'
    FROM order_items i JOIN finished_movements m ON m.item_id=i.id WHERE i.order_id=NEW.id
    GROUP BY i.id HAVING SUM(m.reserved_change)>0;
END;
