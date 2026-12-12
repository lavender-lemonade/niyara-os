CREATE TABLE founder_profiles (
  email TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision>0)
);
CREATE TABLE dashboard_widgets (
  founder TEXT NOT NULL REFERENCES founder_profiles(email),
  widget TEXT NOT NULL,
  position INTEGER NOT NULL CHECK(position>=0),
  visible INTEGER NOT NULL CHECK(visible IN (0,1)),
  expanded INTEGER NOT NULL CHECK(expanded IN (0,1)),
  PRIMARY KEY(founder,widget),
  UNIQUE(founder,position)
);
CREATE TRIGGER founder_profile_insert BEFORE INSERT ON founder_profiles
WHEN NEW.revision<>COALESCE((SELECT revision FROM founder_profiles WHERE email=NEW.email),0)+1
BEGIN SELECT RAISE(ABORT,'Dashboard changed. Refresh before saving'); END;
ALTER TABLE orders ADD COLUMN assignee TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN delivery_date TEXT;
