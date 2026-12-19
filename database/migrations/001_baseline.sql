CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(254) NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND length(email) >= 3),
  display_name varchar(40) NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 3 AND 40),
  password_hash varchar(255) NOT NULL CHECK (char_length(password_hash) >= 50),
  role varchar(10) NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- connect-pg-simple uses tableName: 'sessions', createTableIfMissing: false.
CREATE TABLE sessions (
  sid varchar NOT NULL PRIMARY KEY,
  sess json NOT NULL,
  expire timestamptz NOT NULL
);
CREATE INDEX sessions_expire_idx ON sessions (expire);

CREATE TABLE stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id),
  title varchar(120) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 20 AND 1000),
  genre varchar(20) NOT NULL CHECK (genre IN ('fantasy', 'mystery', 'science-fiction', 'adventure', 'slice-of-life')),
  cover_key varchar(80),
  status varchar(10) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'deleted')),
  start_chapter_id uuid,
  published_at timestamptz,
  hidden_at timestamptz,
  moderation_reason text,
  moderated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'published' OR (start_chapter_id IS NOT NULL AND published_at IS NOT NULL)),
  CHECK ((hidden_at IS NULL AND moderation_reason IS NULL) OR (hidden_at IS NOT NULL AND moderation_reason IS NOT NULL AND char_length(moderation_reason) BETWEEN 5 AND 500 AND moderated_by IS NOT NULL))
);
CREATE INDEX stories_author_status_idx ON stories (author_id, status, updated_at DESC, id);
CREATE INDEX stories_public_idx ON stories (published_at DESC, id) WHERE status = 'published' AND hidden_at IS NULL;

CREATE TABLE chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES stories(id),
  title varchar(120) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 80 AND 5000),
  is_ending boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, id)
);
ALTER TABLE stories ADD CONSTRAINT stories_start_chapter_fk
  FOREIGN KEY (id, start_chapter_id) REFERENCES chapters(story_id, id);

CREATE TABLE choices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES stories(id),
  chapter_id uuid NOT NULL,
  target_chapter_id uuid NOT NULL,
  label varchar(120) NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 120),
  position smallint NOT NULL CHECK (position BETWEEN 1 AND 3),
  FOREIGN KEY (story_id, chapter_id) REFERENCES chapters(story_id, id),
  FOREIGN KEY (story_id, target_chapter_id) REFERENCES chapters(story_id, id),
  CHECK (chapter_id <> target_chapter_id),
  UNIQUE (chapter_id, target_chapter_id),
  CONSTRAINT choices_position_unique UNIQUE (chapter_id, position) DEFERRABLE INITIALLY IMMEDIATE
);

CREATE TABLE playthroughs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  story_id uuid NOT NULL REFERENCES stories(id),
  current_chapter_id uuid NOT NULL,
  ending_chapter_id uuid,
  step integer NOT NULL DEFAULT 0 CHECK (step >= 0),
  status varchar(10) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  started_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  FOREIGN KEY (story_id, current_chapter_id) REFERENCES chapters(story_id, id),
  FOREIGN KEY (story_id, ending_chapter_id) REFERENCES chapters(story_id, id),
  CHECK ((status = 'active' AND ending_chapter_id IS NULL AND completed_at IS NULL) OR
    (status = 'completed' AND ending_chapter_id IS NOT NULL AND completed_at IS NOT NULL AND current_chapter_id = ending_chapter_id))
);
CREATE INDEX playthroughs_user_latest_idx ON playthroughs (user_id, story_id, started_at DESC, id);
CREATE INDEX playthroughs_story_outcome_idx ON playthroughs (story_id, status, ending_chapter_id);

CREATE TABLE playthrough_choices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playthrough_id uuid NOT NULL REFERENCES playthroughs(id),
  step integer NOT NULL CHECK (step >= 1),
  choice_id uuid NOT NULL REFERENCES choices(id),
  selected_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (playthrough_id, step)
);

CREATE TABLE favorites (
  user_id uuid NOT NULL REFERENCES users(id),
  story_id uuid NOT NULL REFERENCES stories(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, story_id)
);

CREATE TABLE community_starters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id),
  title varchar(120) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 20 AND 1000),
  genre varchar(20) NOT NULL CHECK (genre IN ('fantasy', 'mystery', 'science-fiction', 'adventure', 'slice-of-life')),
  cover_key varchar(80),
  opening_body text NOT NULL CHECK (char_length(btrim(opening_body)) BETWEEN 80 AND 5000),
  status varchar(10) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'deleted')),
  published_at timestamptz,
  hidden_at timestamptz,
  moderation_reason text,
  moderated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'published' OR published_at IS NOT NULL),
  CHECK ((hidden_at IS NULL AND moderation_reason IS NULL) OR (hidden_at IS NOT NULL AND moderation_reason IS NOT NULL AND char_length(moderation_reason) BETWEEN 5 AND 500 AND moderated_by IS NOT NULL))
);
CREATE INDEX community_starters_public_idx ON community_starters (published_at DESC, id) WHERE status = 'published' AND hidden_at IS NULL;

CREATE TABLE community_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  starter_id uuid NOT NULL REFERENCES community_starters(id),
  parent_part_id uuid,
  author_id uuid NOT NULL REFERENCES users(id),
  title varchar(120) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 80 AND 3000),
  is_ending boolean NOT NULL DEFAULT false,
  depth smallint NOT NULL CHECK (depth BETWEEN 1 AND 20),
  status varchar(10) NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'deleted')),
  hidden_at timestamptz,
  moderation_reason text,
  moderated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (starter_id, id),
  FOREIGN KEY (starter_id, parent_part_id) REFERENCES community_parts(starter_id, id),
  CHECK (parent_part_id IS DISTINCT FROM id),
  CHECK ((parent_part_id IS NULL AND depth = 1) OR (parent_part_id IS NOT NULL AND depth > 1)),
  CHECK (depth < 20 OR is_ending),
  CHECK ((hidden_at IS NULL AND moderation_reason IS NULL) OR (hidden_at IS NOT NULL AND moderation_reason IS NOT NULL AND char_length(moderation_reason) BETWEEN 5 AND 500 AND moderated_by IS NOT NULL))
);
CREATE INDEX community_parts_children_idx ON community_parts (starter_id, parent_part_id, created_at, id);
CREATE INDEX community_parts_author_idx ON community_parts (author_id, created_at DESC, id);

CREATE TABLE community_bookmarks (
  user_id uuid NOT NULL REFERENCES users(id),
  starter_id uuid NOT NULL REFERENCES community_starters(id),
  part_id uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, starter_id),
  FOREIGN KEY (starter_id, part_id) REFERENCES community_parts(starter_id, id)
);
CREATE INDEX community_bookmarks_latest_idx ON community_bookmarks (user_id, updated_at DESC, starter_id);

CREATE TABLE idempotency_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  operation varchar(80) NOT NULL,
  client_request_id uuid NOT NULL,
  request_hash char(64) NOT NULL,
  response_status smallint CHECK (response_status BETWEEN 200 AND 299),
  response_body jsonb,
  resource_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, operation, client_request_id),
  CHECK ((response_status IS NULL AND response_body IS NULL AND resource_id IS NULL) OR
    (response_status IS NOT NULL AND response_body IS NOT NULL AND resource_id IS NOT NULL))
);
