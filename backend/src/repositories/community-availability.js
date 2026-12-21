// Shared availability rules and lock helpers for community stories (SF-06).
// SF-07/SF-08/SF-09 should reuse these instead of repeating the conditions.
// Aliases are always code constants, never user input.

// An opening is publicly available when it is published and not hidden by moderation.
export function availableOpening(alias = 'cs') {
  return `${alias}.status = 'published' AND ${alias}.hidden_at IS NULL`;
}

// A part is publicly readable when it is published and not hidden. Unavailable parts
// remain in the tree as placeholders, so this decides redaction, not existence.
export function availablePart(alias = 'p') {
  return `${alias}.status = 'published' AND ${alias}.hidden_at IS NULL`;
}

// Public part status for placeholder serialization: deleted wins over hidden.
export function partPublicStatus(alias = 'p') {
  return `CASE
    WHEN ${alias}.status = 'deleted' THEN 'deleted'
    WHEN ${alias}.hidden_at IS NOT NULL THEN 'hidden'
    ELSE 'published'
  END`;
}

// Lock convention: every community write locks the opening row first, then the
// parent/target part. Opening edits, moderation, and first-part creation share it.
export async function lockOpening(client, id) {
  const result = await client.query(
    `
    SELECT id, status, hidden_at, opening_body
    FROM community_starters
    WHERE id = $1
    FOR UPDATE
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

// Call only after lockOpening for the part's opening.
export async function lockPart(client, id) {
  const result = await client.query(
    `
    SELECT id, starter_id, parent_part_id, author_id, depth, is_ending, status, hidden_at
    FROM community_parts
    WHERE id = $1
    FOR UPDATE
    `,
    [id],
  );

  return result.rows[0] ?? null;
}
