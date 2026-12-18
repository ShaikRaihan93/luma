CREATE TABLE app_account (
 id varchar(36) PRIMARY KEY, username varchar(120) NOT NULL UNIQUE, password_hash varchar(255) NOT NULL,
 role varchar(16) NOT NULL, learner_id varchar(255) UNIQUE, created_at timestamp(6) NOT NULL,
 FOREIGN KEY (learner_id) REFERENCES learner(token_hash)
);
CREATE TABLE account_session (
 token_hash varchar(64) PRIMARY KEY, account_id varchar(36) NOT NULL,
 expires_at timestamp(6) NOT NULL, FOREIGN KEY (account_id) REFERENCES app_account(id)
);
CREATE INDEX session_expiry ON account_session(expires_at);
CREATE TABLE admin_audit (
 id varchar(36) PRIMARY KEY, username varchar(120) NOT NULL, action varchar(80) NOT NULL,
 client_address varchar(100), occurred_at timestamp(6) NOT NULL
);
CREATE INDEX audit_date ON admin_audit(occurred_at);
CREATE INDEX learner_created ON learner(created_at);
CREATE INDEX learner_course ON learner(course);
CREATE INDEX activity_date_idx ON learner_activity(activity_date);
