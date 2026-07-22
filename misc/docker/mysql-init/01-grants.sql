-- Runs once, only on a fresh volume (mysql's docker-entrypoint-initdb.d mechanism).
-- `prisma migrate dev` creates/drops a randomly-named shadow database per run to
-- detect drift, then runs full DDL (CREATE, ALTER for FKs, etc.) against it — needs
-- more than the MYSQL_DATABASE-scoped grant the mysql image sets up automatically,
-- so grant ALL on *.* for this local-dev-only user.
GRANT ALL PRIVILEGES ON *.* TO 'teacher-user'@'%';
FLUSH PRIVILEGES;
