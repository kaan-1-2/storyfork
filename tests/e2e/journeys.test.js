// The site as a visitor meets it: the production build, the real API and PostgreSQL, driven
// through Google Chrome. Run "npm run build" first; Chrome must be installed.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

import { createApp } from '../../backend/src/app.js';
import { loadEnvironment } from '../../backend/src/config.js';
import { createPool } from '../../backend/src/repositories/database.js';
import { migrate } from '../../database/migrate.js';
import { bundledStories } from '../../database/seeds/stories.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { testConfig } from '../helpers/config.js';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const picture = fileURLToPath(
  new URL('../../frontend/public/covers/open-book.jpg', import.meta.url),
);
const schema = `sf11_${randomUUID().replaceAll('-', '')}`;
const password = randomBytes(24).toString('hex');
const storyTitle = 'The Lighthouse of Lost Socks';

let basePool, pool, app, server, browser, origin;

before(async () => {
  loadEnvironment();
  const url = assertSafeTestDatabase();
  basePool = createPool(url);
  await basePool.query(`CREATE SCHEMA "${schema}"`);
  pool = createPool(url, { options: `-c search_path=${schema},public` });
  await migrate(pool);
  await seedDemo(pool, {
    adminEmail: 'admin@example.test',
    adminPassword: password,
    memberPassword: password,
  });

  server = createServer((req, res) => app(req, res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://localhost:${server.address().port}`;
  // The same configuration as behind Render's HTTPS proxy, which sets the header below.
  app = createApp({
    pool,
    config: testConfig({ nodeEnv: 'production', publicOrigin: origin, trustProxy: 1 }),
    authOptions: { schemaName: schema },
  });
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio', ...(process.env.E2E_CHROME_ARGS?.split(' ') ?? [])],
  });
});

after(async () => {
  await browser?.close();
  app?.locals.closeAuthentication();
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  await pool?.end();
  await basePool?.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await basePool?.end();
});

async function visitor({ language = 'en', theme = 'midnight', width = 1280, height = 800 } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    extraHTTPHeaders: { 'X-Forwarded-Proto': 'https' },
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(15000);
  await context.addInitScript(
    ([lang, look]) => {
      localStorage.setItem('storyfork.language', lang);
      localStorage.setItem('storyfork.theme', look);
    },
    [language, theme],
  );
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (/Content Security Policy|Minified React/.test(message.text()))
      problems.push(message.text());
  });
  return { page, context, problems };
}

async function signIn(page, email, returnTo = '/') {
  await page.goto(`${origin}/login?returnTo=${encodeURIComponent(returnTo)}`);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.locator('form button[type=submit]').click();
  await page.waitForURL(origin + returnTo);
}

const button = (page, name) => page.getByRole('button', { name, exact: true });

async function addChapter(page, title, isEnding) {
  await page
    .getByRole('button', { name: /Create your first chapter|Add chapter/ })
    .first()
    .click();
  await page.getByLabel('Chapter title').fill(title);
  await page
    .getByLabel('Chapter content')
    .fill(`${title}. `.padEnd(140, 'The sea keeps what it likes. '));
  if (isEnding) await page.getByLabel('This is an ending chapter').check();
  await button(page, 'Create chapter').click();
  await page.getByText(`"${title}" was created successfully.`).waitFor();
}

async function addChoice(page, label, target) {
  await page.getByRole('button', { name: /Add choice/ }).click();
  await page.getByLabel('Choice label').fill(label);
  await page.getByLabel('Target chapter').selectOption({ label: `${target} (Ending)` });
  await button(page, 'Create choice').click();
  await page.getByText(`"${label}" was created successfully.`).waitFor();
}

test('a new member writes a branching story with a cover of their own, and a reader finishes it', async () => {
  const author = await visitor();
  await author.page.goto(`${origin}/register?returnTo=%2Fmy-stories`);
  await author.page.getByLabel('Display name').fill('Nell');
  await author.page.locator('input[type=email]').fill('nell@example.test');
  await author.page.locator('input[type=password]').first().fill(password);
  await author.page.locator('form button[type=submit]').click();
  await author.page.waitForURL(`${origin}/my-stories`);

  await author.page
    .getByRole('button', { name: /Create|New story/ })
    .first()
    .click();
  await author.page.getByLabel('Story title').fill(storyTitle);
  await author.page
    .getByLabel('Description')
    .fill('A keeper collects every sock the sea has taken, and one night the owners come.');
  await author.page.getByLabel('Genre').selectOption({ index: 1 });
  await author.page.locator('input[type=file]').setInputFiles(picture);
  await author.page.getByText('Choose another photo').waitFor();
  await button(author.page, 'Create story').click();

  await author.page.waitForURL(/\/(editor|my-stories)/);
  if (!author.page.url().includes('/editor/'))
    await author.page
      .getByRole('link', { name: /Edit|Open|Continue/ })
      .first()
      .click();
  await author.page.waitForURL(/\/editor\//);
  await addChapter(author.page, 'The knock', false);
  await addChapter(author.page, 'Everyone goes home warm', true);
  await addChapter(author.page, 'The tide takes the light', true);
  await author.page.getByRole('group', { name: 'Story chapters' }).getByText('The knock').click();
  await button(author.page, 'Set as start chapter').click();
  await button(author.page, 'Clear start chapter').waitFor();
  await addChoice(author.page, 'Open the door', 'Everyone goes home warm');
  await addChoice(author.page, 'Put out the lamp', 'The tide takes the light');
  await button(author.page, 'Validate story').click();
  await author.page.getByText('Your story is ready to publish').waitFor();
  await button(author.page, 'Publish story').click();
  await author.page
    .getByRole('dialog')
    .getByRole('button', { name: /Publish/ })
    .click();
  await author.page.getByText('Story published').first().waitFor();

  const reader = await visitor();
  await signIn(reader.page, 'rowan@example.test', '/stories');
  await reader.page
    .getByRole('link', { name: new RegExp(storyTitle) })
    .first()
    .click();
  await reader.page.waitForURL(/\/stories\/[0-9a-f-]+$/);
  const cover = reader.page.locator('main img[src*="/cover"]').first();
  await cover.waitFor();
  assert.ok(await cover.evaluate((image) => image.decode().then(() => image.naturalWidth > 0)));
  await button(reader.page, 'Start reading').click();
  await reader.page.waitForURL(/\/read\//);

  // Leaving in the middle loses nothing.
  await reader.page.getByRole('heading', { name: 'The knock' }).first().waitFor();
  await reader.page.reload();
  await reader.page.getByRole('heading', { name: 'The knock' }).first().waitFor();
  await reader.page.waitForSelector('.cine');
  for (let i = 0; i < 40 && !(await reader.page.locator('.cine-choice').count()); i++) {
    await reader.page.keyboard.press('ArrowRight');
    await reader.page.waitForTimeout(150);
  }
  await reader.page.locator('.cine-choice', { hasText: 'Open the door' }).click();
  await reader.page.getByRole('heading', { name: 'Everyone goes home warm' }).first().waitFor();

  const { rows } = await pool.query(
    `SELECT p.status FROM playthroughs p JOIN stories s ON s.id = p.story_id WHERE s.title = $1`,
    [storyTitle],
  );
  assert.deepEqual(rows, [{ status: 'completed' }]);
  assert.deepEqual([...author.problems, ...reader.problems], []);
  await author.context.close();
  await reader.context.close();
});

test('a member continues a shared story, and a visitor reads the new branch', async () => {
  const { rows } = await pool.query(
    `SELECT id FROM community_starters WHERE status = 'published' ORDER BY id LIMIT 1`,
  );
  const path = `/community/${rows[0].id}`;
  const member = await visitor();
  await signIn(member.page, 'mira@example.test', path);
  await button(member.page, 'Write a new continuation').click();
  await member.page.getByLabel('Continuation title').fill('The lamp under the stairs');
  await member.page
    .getByLabel('Your continuation')
    .fill('Nobody had lit the lamp for years, and yet the glass was warm. '.repeat(5));
  await member.page.locator('form button[type=submit]').click();
  await member.page.waitForURL(/\/parts\//);

  const guest = await visitor();
  await guest.page.goto(member.page.url());
  await guest.page.getByText('The lamp under the stairs').first().waitFor();
  await guest.page.getByRole('link', { name: 'Sign in to write a continuation' }).waitFor();
  assert.deepEqual([...member.problems, ...guest.problems], []);
  await member.context.close();
  await guest.context.close();
});

test('dialogs hold the focus, and an expired session is renewed above the reader', async () => {
  const { page, context, problems } = await visitor();
  await signIn(page, 'rowan@example.test', `/stories/${bundledStories[0].id}`);
  await button(page, 'Start reading').click();
  await page.waitForURL(/\/read\//);

  const focusInside = () =>
    page.evaluate(() => {
      const { activeElement, body } = globalThis.document;
      const open = [...globalThis.document.querySelectorAll('dialog[open]')].at(-1);
      // Between the last and the first button the focus visits the browser's own controls.
      return Boolean(open) && (activeElement === body || open.contains(activeElement));
    });
  const fullText = button(page, 'Show full text');
  await fullText.click();
  await button(page, 'Back to the scene').waitFor();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press(i < 3 ? 'Tab' : 'Shift+Tab');
    assert.ok(await focusInside());
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog[open]', { state: 'detached' });
  assert.ok(await fullText.evaluate((node) => node === globalThis.document.activeElement));

  // The session ends while the text is open; the next request asks for the password again.
  await button(page, 'Skip ⏭').click();
  await context.clearCookies();
  await page.locator('.cine-choice').first().click();
  const form = page.getByRole('dialog', { name: 'Sign in to continue.' });
  await form.waitFor();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  assert.ok(await focusInside());
  // A click reaches the form only if nothing lies over it.
  await form.locator('input[type=password]').click();
  await form.locator('input[type=password]').fill(password);
  await form.locator('button[type=submit]').click();
  await form.waitFor({ state: 'detached' });
  await page.locator('.cine').waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('every main page passes the axe checks and fits a 360 pixel phone', async () => {
  const failures = [];
  const story = `/stories/${bundledStories[0].id}`;
  const visits = [
    [
      { language: 'en', theme: 'midnight' },
      null,
      ['/', '/stories', story, '/community', '/login', '/register'],
    ],
    [
      { language: 'tr', theme: 'paper', width: 360, height: 740 },
      'mira@example.test',
      [
        '/',
        '/stories',
        story,
        '/community',
        '/library',
        '/contributions',
        '/my-stories',
        '/account',
      ],
    ],
    [
      { language: 'en', theme: 'midnight', width: 360, height: 740 },
      'admin@example.test',
      ['/admin'],
    ],
  ];
  for (const [options, email, paths] of visits) {
    const { page, context, problems } = await visitor(options);
    if (email) await signIn(page, email);
    for (const path of paths) {
      await page.goto(origin + path);
      await page.locator('main h1').first().waitFor();
      await page.waitForLoadState('networkidle');
      await page.evaluate(await axeSource());
      const violations = await page.evaluate(async () => {
        const result = await globalThis.axe.run(globalThis.document, {
          runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
        });
        return result.violations.map(
          ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(', ')}`,
        );
      });
      const overflow = await page.evaluate(() => {
        const root = globalThis.document.documentElement;
        return root.scrollWidth - root.clientWidth;
      });
      if (overflow > 0) violations.push(`page is ${overflow}px too wide`);
      failures.push(...violations.map((violation) => `${options.theme} ${path} ${violation}`));
    }
    failures.push(...problems);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

let source;
async function axeSource() {
  source ??= (await import('node:fs/promises')).readFile(axePath, 'utf8');
  return source;
}
