-- An author can give a story a picture of their own. It lives in the database because the
-- disk of a hosted web service is temporary; one small picture per story keeps that cheap.
CREATE TABLE story_covers (
  story_id uuid PRIMARY KEY REFERENCES stories(id),
  version uuid NOT NULL DEFAULT gen_random_uuid(),
  content_type varchar(20) NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  image bytea NOT NULL CHECK (octet_length(image) BETWEEN 100 AND 1048576),
  created_at timestamptz NOT NULL DEFAULT now()
);
