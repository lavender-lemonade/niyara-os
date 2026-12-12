CREATE TABLE bulk_order_changes (
  request_id TEXT NOT NULL REFERENCES audit_logs(id) DEFERRABLE INITIALLY DEFERRED,
  order_id TEXT NOT NULL REFERENCES orders(id),
  prior_status TEXT NOT NULL,
  next_status TEXT NOT NULL,
  PRIMARY KEY(request_id,order_id)
);
