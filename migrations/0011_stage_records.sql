ALTER TABLE stages ADD COLUMN assignee TEXT NOT NULL DEFAULT '';
CREATE TABLE stage_checklist (
  id TEXT PRIMARY KEY,
  stage_id TEXT NOT NULL REFERENCES stages(id),
  description TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1))
);
CREATE INDEX stage_checklist_stage ON stage_checklist(stage_id);
CREATE TABLE stage_records (
  id TEXT PRIMARY KEY,
  stage_id TEXT NOT NULL REFERENCES stages(id),
  kind TEXT NOT NULL CHECK(kind IN ('note','rework','rejection')),
  note TEXT NOT NULL,
  active_minutes INTEGER NOT NULL CHECK(active_minutes>=0),
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TEXT
);
CREATE INDEX stage_records_stage ON stage_records(stage_id);
CREATE TABLE production_batches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE production_batch_stages (
  batch_id TEXT NOT NULL REFERENCES production_batches(id),
  stage_id TEXT NOT NULL UNIQUE REFERENCES stages(id),
  PRIMARY KEY(batch_id,stage_id)
);
CREATE VIEW open_production_stages AS
SELECT s.id FROM stages s JOIN order_items i ON i.id=s.item_id JOIN orders o ON o.id=i.order_id
WHERE s.status='pending' AND o.status='confirmed';
CREATE TRIGGER check_insert_open BEFORE INSERT ON stage_checklist WHEN NEW.stage_id NOT IN (SELECT id FROM open_production_stages)
BEGIN SELECT RAISE(ABORT,'Stage is closed'); END;
CREATE TRIGGER check_update_open BEFORE UPDATE OF done ON stage_checklist WHEN NEW.stage_id NOT IN (SELECT id FROM open_production_stages)
BEGIN SELECT RAISE(ABORT,'Stage is closed'); END;
CREATE TRIGGER stage_record_open BEFORE INSERT ON stage_records WHEN NEW.stage_id NOT IN (SELECT id FROM open_production_stages)
BEGIN SELECT RAISE(ABORT,'Stage is closed'); END;
CREATE TRIGGER resolve_stage_record BEFORE UPDATE OF resolved_at ON stage_records WHEN OLD.kind='note' OR OLD.resolved_at IS NOT NULL
 OR NEW.stage_id NOT IN (SELECT id FROM open_production_stages)
BEGIN SELECT RAISE(ABORT,'Stage issue is closed'); END;
CREATE TRIGGER assign_stage_open BEFORE UPDATE OF assignee ON stages WHEN NEW.id NOT IN (SELECT id FROM open_production_stages)
BEGIN SELECT RAISE(ABORT,'Stage is closed'); END;
CREATE TRIGGER stage_records_guard BEFORE UPDATE OF status ON stages WHEN NEW.status='done' AND (
  EXISTS(SELECT 1 FROM stage_checklist WHERE stage_id=NEW.id AND done=0)
  OR EXISTS(SELECT 1 FROM stage_records WHERE stage_id=NEW.id AND kind IN ('rejection','rework') AND resolved_at IS NULL))
BEGIN SELECT RAISE(ABORT,'Complete the checklist and resolve open stage issues'); END;
CREATE TRIGGER batch_independent_items BEFORE INSERT ON production_batch_stages WHEN EXISTS(
  SELECT 1 FROM production_batch_stages b JOIN stages s ON s.id=b.stage_id
  WHERE b.batch_id=NEW.batch_id AND s.item_id=(SELECT item_id FROM stages WHERE id=NEW.stage_id))
BEGIN SELECT RAISE(ABORT,'Choose separate order lines for a production batch'); END;
