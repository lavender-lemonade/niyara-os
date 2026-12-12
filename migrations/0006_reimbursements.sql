ALTER TABLE stock_movements ADD COLUMN paid_by TEXT;
CREATE TABLE reimbursements (
  id TEXT PRIMARY KEY,
  expense_id TEXT REFERENCES expenses(id),
  purchase_id TEXT REFERENCES stock_movements(id),
  amount INTEGER NOT NULL CHECK(amount>0),
  paid_date TEXT NOT NULL,
  reference TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK((expense_id IS NOT NULL)+(purchase_id IS NOT NULL)=1)
);
CREATE INDEX reimbursement_expense ON reimbursements(expense_id);
CREATE INDEX reimbursement_purchase ON reimbursements(purchase_id);
CREATE VIEW reimbursement_claims AS
  SELECT 'expense' kind,e.id,e.paid_by,e.description,e.expense_date incurred_date,e.amount,
    COALESCE((SELECT SUM(r.amount) FROM reimbursements r WHERE r.expense_id=e.id),0) reimbursed
    FROM expenses e WHERE e.paid_by NOT IN ('Business account','Other','')
  UNION ALL
  SELECT 'purchase',m.id,m.paid_by,'Stock purchase · '||a.name,date(m.created_at,'+5 hours','+30 minutes'),m.cost,
    COALESCE((SELECT SUM(r.amount) FROM reimbursements r WHERE r.purchase_id=m.id),0)
    FROM stock_movements m JOIN materials a ON a.id=m.material_id
    WHERE m.kind='purchase' AND m.cost>0 AND m.paid_by NOT IN ('Business account','Other','');

CREATE TRIGGER reimbursement_guard BEFORE INSERT ON reimbursements
WHEN NOT EXISTS(SELECT 1 FROM reimbursement_claims c WHERE
  ((c.kind='expense' AND c.id=NEW.expense_id) OR (c.kind='purchase' AND c.id=NEW.purchase_id))
  AND NEW.amount<=c.amount-c.reimbursed AND NEW.paid_date>=c.incurred_date)
BEGIN SELECT RAISE(ABORT,'Check the remaining claim amount, payer and reimbursement date'); END;
