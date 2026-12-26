CREATE TABLE pl_account (
  space TEXT NOT NULL, login TEXT NOT NULL, profile TEXT NOT NULL,
  salt TEXT NOT NULL, verifier TEXT NOT NULL,
  PRIMARY KEY(space,login)
);
--> statement-breakpoint
CREATE TABLE pl_profile_session (
  space TEXT NOT NULL, ticket TEXT NOT NULL, profile TEXT NOT NULL,
  pair TEXT, expiry INTEGER NOT NULL,
  PRIMARY KEY(space,ticket)
);
--> statement-breakpoint
CREATE TABLE pl_class (
  space TEXT NOT NULL, code TEXT NOT NULL, teacher TEXT NOT NULL, label TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1, body TEXT NOT NULL,
  PRIMARY KEY(space,code), UNIQUE(space,teacher,label)
);
