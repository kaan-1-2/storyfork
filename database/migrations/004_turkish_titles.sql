-- The bundled stories have a Turkish title, so a search in either language finds them.
-- Stories written by members have one title only and leave this empty.
ALTER TABLE stories ADD COLUMN title_tr text;
ALTER TABLE community_starters ADD COLUMN title_tr text;
