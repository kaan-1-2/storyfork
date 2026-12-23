import { testConfig } from '../helpers/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../../backend/src/app.js';
import { AppError, errorHandler } from '../../backend/src/middleware/errors.js';
import { removeTemporaryDirectory } from '../helpers/temporary-directory.js';

const pool = {
  async query() {
    return { rows: [{ '?column?': 1 }] };
  },
};
const app = createApp({ pool, config: testConfig() });

test('health succeeds only when its database query succeeds', async () => {
  const response = await request(app).get('/api/v1/health').expect(200);
  assert.deepEqual(response.body, { data: { status: 'ok' } });
  assert.match(response.headers['x-request-id'], /^[a-f0-9-]{36}$/);
  const unavailable = createApp({
    pool: {
      async query() {
        throw new Error('password=must-not-leak');
      },
    },
    config: testConfig(),
  });
  const failed = await request(unavailable).get('/api/v1/health').expect(503);
  assert.equal(failed.body.error.code, 'SERVICE_UNAVAILABLE');
  assert.deepEqual(failed.body.error.details, []);
  assert.ok(!failed.text.includes('must-not-leak'));
});

test('catalogue responds independently of database availability and exposes only local cover URLs', async () => {
  const response = await request(app).get('/api/v1/catalogue').expect(200);
  assert.equal(response.body.data.genres.length, 5);
  assert.equal(response.body.data.covers.length, 10);
  assert.ok(
    response.body.data.covers.every(
      (cover) => cover.url.startsWith('/covers/') && cover.attribution,
    ),
  );
});

test('unknown API routes stay JSON even when requesting HTML', async () => {
  const response = await request(app)
    .get('/api/v1/unknown')
    .set('Accept', 'text/html')
    .expect(404)
    .expect('Content-Type', /json/);
  assert.equal(response.body.error.code, 'NOT_FOUND');
  await request(app).get('/api/v2/health').expect(404).expect('Content-Type', /json/);
});

test('invalid JSON, excess payloads, and safe-method bodies return safe errors', async () => {
  const invalid = await request(app)
    .post('/api/v1/unknown')
    .set('Content-Type', 'application/json')
    .send('{private:')
    .expect(400);
  assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
  assert.ok(!invalid.text.includes('private'));
  const excess = await request(app)
    .post('/api/v1/unknown')
    .send({ text: 'a'.repeat(65536) })
    .expect(413);
  assert.equal(excess.body.error.code, 'PAYLOAD_TOO_LARGE');
  await request(app).get('/api/v1/health').send({ unexpected: true }).expect(400);
  await request(app).delete('/api/v1/unknown').send({ unexpected: true }).expect(400);
});

test('production serves nested SPA routes and static files without swallowing API errors', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'storyfork-static-'));
  try {
    await writeFile(
      join(directory, 'index.html'),
      '<!doctype html><title>StoryFork fixture</title>',
    );
    await writeFile(join(directory, 'asset.txt'), 'static fixture');
    const production = createApp({
      pool,
      config: testConfig({ nodeEnv: 'production' }),
      frontendDist: directory,
    });
    await request(production)
      .get('/stories/example/deep')
      .set('Accept', 'text/html')
      .expect(200)
      .expect(/StoryFork fixture/);
    await request(production)
      .get('/')
      .expect(200)
      .expect(/StoryFork fixture/);
    await request(production).get('/asset.txt').expect(200).expect('static fixture');
    await request(production).get('/missing.svg').expect(404);
    await request(production)
      .get('/api/v1/missing')
      .set('Accept', 'text/html')
      .expect(404)
      .expect('Content-Type', /json/);
  } finally {
    await removeTemporaryDirectory(directory);
  }
});

test('explicit application errors retain only their documented envelope', () => {
  const response = {
    locals: {},
    headersSent: false,
    status(value) {
      this.statusCode = value;
      return this;
    },
    json(value) {
      this.body = value;
    },
  };
  errorHandler(
    new AppError(409, 'PART_LOCKED', 'This part already has a continuation.'),
    {},
    response,
    () => {},
  );
  assert.equal(response.statusCode, 409);
  assert.deepEqual(response.body.error.details, []);
  assert.equal(response.body.error.code, 'PART_LOCKED');
});
