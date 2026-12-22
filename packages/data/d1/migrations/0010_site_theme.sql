CREATE TABLE db_site_settings_next (
    key TEXT PRIMARY KEY CHECK (key IN ('analytics', 'contentLicense', 'theme')),
    value TEXT NOT NULL CHECK (json_valid(value) AND json_type(value) = 'object' AND length(value) <= 16384),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO db_site_settings_next (key, value, updated_at)
SELECT key, value, updated_at FROM db_site_settings;

DROP TABLE db_site_settings;

ALTER TABLE db_site_settings_next RENAME TO db_site_settings;

CREATE TRIGGER db_site_settings_cache_insert AFTER INSERT ON db_site_settings
BEGIN
    UPDATE db_cache_generations SET gen = gen + 1 WHERE domain = 'site';
END;

CREATE TRIGGER db_site_settings_cache_update AFTER UPDATE ON db_site_settings
BEGIN
    UPDATE db_cache_generations SET gen = gen + 1 WHERE domain = 'site';
END;

CREATE TRIGGER db_site_settings_cache_delete AFTER DELETE ON db_site_settings
BEGIN
    UPDATE db_cache_generations SET gen = gen + 1 WHERE domain = 'site';
END;
