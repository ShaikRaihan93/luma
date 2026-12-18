CREATE TABLE learner (
 token_hash varchar(255) NOT NULL PRIMARY KEY, course varchar(255), daily_goal integer NOT NULL,
 name varchar(255), version bigint, zone varchar(255), created_at timestamp(6), last_active_at timestamp(6), public_id varchar(255)
);
CREATE TABLE learner_activity (
 learner_id varchar(255) NOT NULL, xp integer, activity_date date NOT NULL,
 PRIMARY KEY (learner_id, activity_date), FOREIGN KEY (learner_id) REFERENCES learner(token_hash)
);
CREATE TABLE learner_chat_days (
 learner_id varchar(255) NOT NULL, chat_days date, FOREIGN KEY (learner_id) REFERENCES learner(token_hash)
);
CREATE TABLE learner_completions (
 learner_id varchar(255) NOT NULL, score integer, exercise_id varchar(255) NOT NULL,
 PRIMARY KEY (learner_id, exercise_id), FOREIGN KEY (learner_id) REFERENCES learner(token_hash)
);
