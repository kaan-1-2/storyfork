-- An official community opening may continue a specific ending of a branching story.
-- When a reader reaches that ending, the reader is invited to write what happens next.
ALTER TABLE community_starters ADD COLUMN source_chapter_id uuid REFERENCES chapters(id);
CREATE INDEX community_starters_source_chapter_idx ON community_starters (source_chapter_id) WHERE source_chapter_id IS NOT NULL;
