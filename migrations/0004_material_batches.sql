CREATE TABLE material_batches (
  id TEXT PRIMARY KEY,
  material_id TEXT NOT NULL REFERENCES materials(id),
  receipt_id TEXT UNIQUE REFERENCES stock_movements(id),
  label TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  received_quantity INTEGER NOT NULL CHECK(received_quantity>0),
  total_cost INTEGER CHECK(total_cost>=0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX batch_fifo ON material_batches(material_id,created_at);
CREATE TABLE batch_uses (
  movement_id TEXT NOT NULL REFERENCES stock_movements(id),
  batch_id TEXT NOT NULL REFERENCES material_batches(id),
  quantity INTEGER NOT NULL CHECK(quantity>0),
  cost INTEGER CHECK(cost>=0),
  PRIMARY KEY(movement_id,batch_id)
);
CREATE INDEX batch_history ON batch_uses(batch_id);
CREATE TABLE drying_runs (
  id TEXT PRIMARY KEY,
  input_batch_id TEXT NOT NULL REFERENCES material_batches(id),
  input_quantity INTEGER NOT NULL CHECK(input_quantity>0),
  output_material_id TEXT NOT NULL REFERENCES materials(id),
  output_quantity INTEGER NOT NULL CHECK(output_quantity>0),
  label TEXT NOT NULL,
  location TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE stock_movements ADD COLUMN batch_label TEXT NOT NULL DEFAULT '';
ALTER TABLE stock_movements ADD COLUMN location TEXT NOT NULL DEFAULT '';
ALTER TABLE stock_movements ADD COLUMN preferred_batch TEXT REFERENCES material_batches(id);
ALTER TABLE stock_movements ADD COLUMN drying_id TEXT REFERENCES drying_runs(id);

-- Earlier movements have no lot attribution. Preserve physical stock and leave its value unknown.
INSERT INTO material_batches(id,material_id,label,received_quantity)
SELECT 'opening:' || id,id,'Opening stock',physical FROM inventory WHERE physical>0;

CREATE VIEW batch_balances AS
SELECT b.*,b.received_quantity-COALESCE(SUM(u.quantity),0) remaining,
       b.total_cost-SUM(CASE WHEN u.quantity IS NULL THEN 0 ELSE u.cost END) remaining_cost
FROM material_batches b LEFT JOIN batch_uses u ON u.batch_id=b.id GROUP BY b.id;

CREATE TRIGGER material_batch_receipt AFTER INSERT ON stock_movements WHEN NEW.quantity>0 BEGIN
  INSERT INTO material_batches(id,material_id,receipt_id,label,location,received_quantity,total_cost)
  VALUES(NEW.id, NEW.material_id, NEW.id,
         COALESCE(NULLIF(NEW.batch_label,''),NEW.id),NEW.location,NEW.quantity,
         CASE WHEN NEW.kind='purchase' THEN NEW.cost
              WHEN NEW.drying_id IS NOT NULL THEN (SELECT cost FROM batch_uses WHERE movement_id=NEW.drying_id||':input')
              ELSE NULL END);
END;

CREATE TRIGGER material_batch_usage AFTER INSERT ON stock_movements WHEN NEW.quantity<0 BEGIN
  INSERT INTO batch_uses(movement_id,batch_id,quantity,cost)
  SELECT NEW.id,id,taken,
    ((received_quantity-remaining+taken)*total_cost/received_quantity)
      - ((received_quantity-remaining)*total_cost/received_quantity)
  FROM (
    SELECT available.*,MIN(remaining,-NEW.quantity-earlier) taken FROM (
      SELECT balances.*, COALESCE(SUM(remaining) OVER (
        ORDER BY created_at,seq ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) earlier
      FROM (SELECT bb.*,b.rowid seq FROM batch_balances bb JOIN material_batches b ON b.id=bb.id
            WHERE bb.material_id=NEW.material_id AND bb.remaining>0
              AND (NEW.preferred_batch IS NULL OR bb.id=NEW.preferred_batch)) balances
    ) available WHERE earlier < -NEW.quantity
  );
  SELECT CASE WHEN (SELECT COALESCE(SUM(quantity),0) FROM batch_uses WHERE movement_id=NEW.id) <> -NEW.quantity
    THEN RAISE(ABORT,'Insufficient stock in the selected batch') END;
END;

CREATE TRIGGER drying_transfer AFTER INSERT ON drying_runs BEGIN
  SELECT CASE WHEN NEW.output_material_id=(SELECT material_id FROM material_batches WHERE id=NEW.input_batch_id)
    THEN RAISE(ABORT,'Select a different output material') END;
  INSERT INTO stock_movements(id,material_id,quantity,kind,preferred_batch,drying_id,note)
    SELECT NEW.id||':input',material_id,-NEW.input_quantity,'adjustment',id,NEW.id,'Drying input'
    FROM material_batches WHERE id=NEW.input_batch_id;
  INSERT INTO stock_movements(id,material_id,quantity,kind,drying_id,batch_label,location,note)
    VALUES(NEW.id||':output',NEW.output_material_id,NEW.output_quantity,'adjustment',NEW.id,NEW.label,NEW.location,'Drying output');
END;
