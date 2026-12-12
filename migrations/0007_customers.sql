ALTER TABLE customers ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
CREATE TABLE customer_notes (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  order_id TEXT REFERENCES orders(id),
  kind TEXT NOT NULL CHECK(kind IN ('Preference','Communication','Feedback')),
  note TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX customer_notes_history ON customer_notes(customer_id,created_at);
ALTER TABLE tasks ADD COLUMN customer_id TEXT REFERENCES customers(id);

CREATE TABLE order_contacts (
  order_id TEXT PRIMARY KEY REFERENCES orders(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  captured_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO order_contacts(order_id,name,phone,email,address)
  SELECT o.id,c.name,c.phone,c.email,c.address FROM orders o JOIN customers c ON c.id=o.customer_id;
CREATE TRIGGER snapshot_order_contact AFTER INSERT ON orders BEGIN
  INSERT INTO order_contacts(order_id,name,phone,email,address)
  SELECT NEW.id,name,phone,email,address FROM customers WHERE id=NEW.customer_id;
END;
CREATE TRIGGER change_order_contact AFTER UPDATE OF customer_id ON orders WHEN NEW.customer_id<>OLD.customer_id BEGIN
  UPDATE order_contacts SET (name,phone,email,address)=(SELECT name,phone,email,address FROM customers WHERE id=NEW.customer_id),
    captured_at=CURRENT_TIMESTAMP WHERE order_id=NEW.id;
END;
CREATE TRIGGER customer_revision_guard BEFORE UPDATE OF revision ON customers WHEN NEW.revision<>OLD.revision+1 BEGIN
  SELECT RAISE(ABORT,'Customer changed. Refresh before editing');
END;
CREATE TRIGGER customer_note_order_guard BEFORE INSERT ON customer_notes WHEN NEW.order_id IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM orders WHERE id=NEW.order_id AND customer_id=NEW.customer_id)
BEGIN SELECT RAISE(ABORT,'Order belongs to another customer'); END;
