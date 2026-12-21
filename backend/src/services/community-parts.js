import { AppError } from '../middleware/errors.js';
import { createCommunityRepository } from '../repositories/community.js';
import { createCommunityPartRepository, toPart } from '../repositories/community-parts.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

function validateId(id, label = 'resource ID') {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof id !== 'string' || !pattern.test(id)) {
    invalid(`Invalid ${label}.`);
  }

  return id;
}

function parseInteger(value, fallback, min, max) {
  if (value === undefined) return fallback;

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    invalid('Invalid pagination value.');
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < min || number > max) {
    invalid('Pagination value is out of range.');
  }

  return number;
}

function parsePagination(query) {
  return {
    page: parseInteger(query.page, 1, 1, Number.MAX_SAFE_INTEGER),
    pageSize: parseInteger(query.pageSize, 12, 1, 50),
  };
}

// Omitting parentPartId lists the opening's own children; otherwise it must be a UUID.
function parseParentPartId(query) {
  if (query.parentPartId === undefined) return null;

  return validateId(query.parentPartId, 'parent part ID');
}

const CREATE_FIELDS = ['parentPartId', 'title', 'body', 'isEnding', 'clientRequestId'];

// Lengths count Unicode characters after trimming, like the database checks.
function readText(value, label, min, max) {
  if (typeof value !== 'string') invalid(`${label} must be text.`);

  const text = value.trim();
  const length = [...text].length;

  if (text.includes('\u0000')) invalid(`${label} contains an invalid character.`);

  if (length < min || length > max) {
    invalid(`${label} must contain ${min}-${max} characters.`);
  }

  return text;
}

// The server decides author, depth, and status, so the client may send only these fields.
function validateCreateBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('A JSON object is required.');
  }

  const keys = Object.keys(body);

  if (
    keys.some((key) => !CREATE_FIELDS.includes(key)) ||
    CREATE_FIELDS.some((field) => !keys.includes(field))
  ) {
    invalid(`Send exactly these fields: ${CREATE_FIELDS.join(', ')}.`);
  }

  if (typeof body.isEnding !== 'boolean') invalid('isEnding must be true or false.');

  return {
    // null continues the opening itself; otherwise the parent is one of its parts.
    parentPartId:
      body.parentPartId === null
        ? null
        : validateId(body.parentPartId, 'parent part ID').toLowerCase(),
    title: readText(body.title, 'Title', 1, 120),
    body: readText(body.body, 'Body', 80, 3000),
    isEnding: body.isEnding,
    clientRequestId: validateId(body.clientRequestId, 'client request ID').toLowerCase(),
  };
}

const EDIT_FIELDS = ['title', 'body', 'isEnding'];

// An edit may change the text and the ending flag only; a part never moves to a new parent.
function validateEditBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('A JSON object is required.');
  }

  const keys = Object.keys(body);

  if (!keys.length || keys.some((key) => !EDIT_FIELDS.includes(key))) {
    invalid(`Send at least one of these fields: ${EDIT_FIELDS.join(', ')}.`);
  }

  const changes = {};

  if ('title' in body) changes.title = readText(body.title, 'Title', 1, 120);
  if ('body' in body) changes.body = readText(body.body, 'Body', 80, 3000);

  if ('isEnding' in body) {
    if (typeof body.isEnding !== 'boolean') invalid('isEnding must be true or false.');

    changes.isEnding = body.isEnding;
  }

  return changes;
}

export function createCommunityPartService(pool) {
  const repository = createCommunityPartRepository(pool);
  const openings = createCommunityRepository(pool);

  async function listChildren(openingId, query, viewerId) {
    validateId(openingId, 'community story ID');

    const parentPartId = parseParentPartId(query);
    const result = await repository.listChildren(openingId, parentPartId, parsePagination(query));

    // An unavailable opening and a parent from another opening look the same: not found.
    if (!result) notFound();

    return {
      data: result.rows.map((row) => toPart(row, viewerId)),
      pagination: result.pagination,
    };
  }

  async function getPath(partId, viewerId) {
    validateId(partId, 'part ID');

    const rows = await repository.listAncestry(partId);

    if (!rows.length) notFound();

    // A hidden, draft, or deleted opening makes every path under it unavailable.
    const story = await openings.getPublicOpening(rows[0].communityStoryId);

    if (!story) notFound();

    return {
      story,
      parts: rows.map((row) => toPart(row, viewerId)),
      currentPartId: rows[rows.length - 1].id,
    };
  }

  async function create(openingId, userId, body) {
    validateId(openingId, 'community story ID');

    return repository.create(userId, openingId.toLowerCase(), validateCreateBody(body));
  }

  async function update(partId, userId, body) {
    validateId(partId, 'part ID');

    return repository.update(userId, partId.toLowerCase(), validateEditBody(body));
  }

  async function remove(partId, userId) {
    validateId(partId, 'part ID');

    await repository.remove(userId, partId.toLowerCase());
  }

  return {
    listChildren,
    getPath,
    create,
    update,
    remove,
  };
}
