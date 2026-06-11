SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE send_logs;
TRUNCATE TABLE scheduled_emails;
TRUNCATE TABLE prospects;
TRUNCATE TABLE sequence_steps;
TRUNCATE TABLE sequences;
TRUNCATE TABLE mailboxes;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- Password hash for 'password123'
INSERT INTO users (id, email, password_hash) VALUES
(1, 'alice@test.com', '$2b$10$kVnSgO8HI5NUGtFWx0muOenOkpDI5FwqDJ62Ponv3ODU4qtcQC2zq'),
(2, 'bob@test.com', '$2b$10$kVnSgO8HI5NUGtFWx0muOenOkpDI5FwqDJ62Ponv3ODU4qtcQC2zq');

INSERT INTO mailboxes (id, user_id, email, daily_limit, hourly_limit) VALUES
(1, 1, 'alice1@test.com', 100, 10),
(2, 1, 'alice2@test.com', 100, 10),
(3, 1, 'alice3@test.com', 100, 10),
(4, 2, 'bob1@test.com', 50, 5);

INSERT INTO sequences (id, user_id, name, status) VALUES
(1, 1, 'Welcome Sequence', 'active'),
(2, 1, 'Follow-up Sequence', 'draft');

INSERT INTO sequence_steps (id, sequence_id, step_order, delay_days, subject, body) VALUES
(1, 1, 1, 0, 'Welcome!', 'Hello there.'),
(2, 1, 2, 2, 'Still interested?', 'Checking in.');

INSERT INTO prospects (id, sequence_id, email, name, status) VALUES
(1, 1, 'prospect1@example.com', 'Prospect One', 'active'),
(2, 1, 'prospect2@example.com', 'Prospect Two', 'active');

INSERT INTO scheduled_emails (id, sequence_id, step_id, prospect_id, mailbox_id, scheduled_at, status) VALUES
(1, 1, 1, 1, 1, NOW(), 'pending'),
(2, 1, 1, 2, 2, NOW(), 'pending');
