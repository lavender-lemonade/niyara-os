CREATE VIEW dispatch_ready AS SELECT o.id,o.number,o.dispatch_date,o.assignee FROM orders o
WHERE o.status='confirmed'
  AND NOT EXISTS(SELECT 1 FROM order_items i JOIN stages s ON s.item_id=i.id WHERE i.order_id=o.id AND s.status<>'done')
  AND NOT EXISTS(SELECT 1 FROM reservations r WHERE r.order_id=o.id AND r.status='active');

CREATE TRIGGER create_dispatch_after_packaging AFTER UPDATE OF status ON stages WHEN NEW.status='done' BEGIN
  INSERT OR IGNORE INTO tasks(id,title,due_date,assignee,order_id)
    SELECT 'dispatch:'||id,'Dispatch order '||number,dispatch_date,assignee,id FROM dispatch_ready
    WHERE id=(SELECT order_id FROM order_items WHERE id=NEW.item_id);
END;
CREATE TRIGGER create_dispatch_after_usage AFTER UPDATE OF status ON reservations WHEN NEW.status='consumed' BEGIN
  INSERT OR IGNORE INTO tasks(id,title,due_date,assignee,order_id)
    SELECT 'dispatch:'||id,'Dispatch order '||number,dispatch_date,assignee,id FROM dispatch_ready WHERE id=NEW.order_id;
END;
CREATE TRIGGER finish_production_task AFTER INSERT ON tasks WHEN NEW.id='dispatch:'||NEW.order_id BEGIN
  UPDATE tasks SET done=1 WHERE id='produce:'||NEW.order_id;
END;
CREATE TRIGGER assign_production_task AFTER INSERT ON tasks WHEN NEW.id='produce:'||NEW.order_id BEGIN
  UPDATE tasks SET assignee=(SELECT assignee FROM orders WHERE id=NEW.order_id) WHERE id=NEW.id;
END;
INSERT OR IGNORE INTO tasks(id,title,due_date,assignee,order_id)
SELECT 'dispatch:'||id,'Dispatch order '||number,dispatch_date,assignee,id FROM dispatch_ready;
