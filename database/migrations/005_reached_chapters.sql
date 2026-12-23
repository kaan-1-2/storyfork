-- Remembers where a choice led at the moment it was made. A later release may give a bundled
-- choice another target; without this, the history of an older run would change with it.
ALTER TABLE playthrough_choices ADD COLUMN reached_chapter_id uuid REFERENCES chapters(id);

-- In existing runs, a step led to the chapter of the next choice, and the last one to the
-- chapter where the run stands now.
UPDATE playthrough_choices pc
SET reached_chapter_id = COALESCE(
  (
    SELECT c.chapter_id
    FROM playthrough_choices later
    JOIN choices c ON c.id = later.choice_id
    WHERE later.playthrough_id = pc.playthrough_id AND later.step = pc.step + 1
  ),
  (SELECT p.current_chapter_id FROM playthroughs p WHERE p.id = pc.playthrough_id)
);

ALTER TABLE playthrough_choices ALTER COLUMN reached_chapter_id SET NOT NULL;
