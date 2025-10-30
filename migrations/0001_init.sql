CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service    TEXT NOT NULL,
  url        TEXT NOT NULL,
  from_agent TEXT NOT NULL,
  status     TEXT NOT NULL,
  at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_service_at ON reports(service, at DESC);
