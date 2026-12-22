ALTER TABLE db_posts ADD COLUMN publish_at TEXT CHECK (
    publish_at IS NULL OR (
        published = 0
        AND publish_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'
    )
);

CREATE INDEX db_posts_publish_at_idx ON db_posts (publish_at) WHERE publish_at IS NOT NULL;
