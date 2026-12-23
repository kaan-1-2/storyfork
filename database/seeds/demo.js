import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvironment, readConfig } from '../../backend/src/config.js';
import { createPool, withTransaction } from '../../backend/src/repositories/database.js';
import { hashPassword, validatePassword } from '../../backend/src/services/passwords.js';
import { demoIds, chapters, openings, parts } from './content.js';
import { bundledStories } from './stories.js';
import { loadContent, translateContent } from '../../frontend/src/i18n/translate.js';

export function readSeedOptions(env = process.env, { allowProduction = false } = {}) {
  if (env.NODE_ENV === 'production' && !allowProduction)
    throw new Error('Production demo seeding requires --allow-production.');
  const adminEmail = (env.DEMO_ADMIN_EMAIL || 'admin@example.test').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail) || adminEmail.length > 254)
    throw new Error('DEMO_ADMIN_EMAIL must be valid.');
  validatePassword(env.DEMO_ADMIN_PASSWORD);
  validatePassword(env.DEMO_MEMBER_PASSWORD);
  if (
    [env.DEMO_ADMIN_PASSWORD, env.DEMO_MEMBER_PASSWORD].some((password) =>
      password.startsWith('replace-'),
    )
  )
    throw new Error('Replace the example demo passwords first.');
  return {
    adminEmail,
    adminPassword: env.DEMO_ADMIN_PASSWORD,
    memberPassword: env.DEMO_MEMBER_PASSWORD,
  };
}

export async function seedDemo(pool, options) {
  validatePassword(options.adminPassword);
  validatePassword(options.memberPassword);
  await loadContent('tr');
  const [adminHash, memberHash] = await Promise.all([
    hashPassword(options.adminPassword),
    hashPassword(options.memberPassword),
  ]);
  return withTransaction(pool, async (client) => {
    await client.query('SELECT pg_advisory_xact_lock($1)', [748218314]);
    const accounts = [
      [demoIds.admin, options.adminEmail, 'StoryFork Admin', adminHash, 'admin'],
      [demoIds.memberA, 'mira@example.test', 'Mira Vale', memberHash, 'member'],
      [demoIds.memberB, 'rowan@example.test', 'Rowan Ash', memberHash, 'member'],
    ];
    for (const account of accounts) {
      await client.query(
        'INSERT INTO users (id,email,display_name,password_hash,role) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING',
        account,
      );
      const { rows } = await client.query('SELECT email,role FROM users WHERE id=$1', [account[0]]);
      if (rows[0].email !== account[1] || rows[0].role !== account[4])
        throw new Error('Demo account identity conflicts with existing data.');
    }
    // Published stories grow between releases, so a repeated seed brings an existing database
    // to the current text and routes. Choice ids never change, and every run keeps the chapters
    // that it reached, so a new target changes the way ahead but never what was already read.
    for (const story of bundledStories) {
      await client.query(
        'INSERT INTO stories (id,author_id,title,description,genre,cover_key,title_tr) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO UPDATE SET description=EXCLUDED.description,cover_key=EXCLUDED.cover_key,title_tr=EXCLUDED.title_tr,updated_at=now() WHERE (stories.description,stories.cover_key,stories.title_tr) IS DISTINCT FROM (EXCLUDED.description,EXCLUDED.cover_key,EXCLUDED.title_tr)',
        [
          story.id,
          story.authorId,
          story.title,
          story.description,
          story.genre,
          story.coverKey,
          translateContent(story.title, 'tr'),
        ],
      );
      for (const chapter of story.chapters)
        await client.query(
          'INSERT INTO chapters (id,story_id,title,body,is_ending) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,body=EXCLUDED.body,updated_at=now() WHERE (chapters.title,chapters.body) IS DISTINCT FROM (EXCLUDED.title,EXCLUDED.body)',
          [chapter.id, story.id, chapter.title, chapter.body, chapter.isEnding],
        );
      for (const choice of story.choices)
        await client.query(
          'INSERT INTO choices (id,story_id,chapter_id,target_chapter_id,label,position) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO UPDATE SET target_chapter_id=EXCLUDED.target_chapter_id,label=EXCLUDED.label WHERE (choices.target_chapter_id,choices.label) IS DISTINCT FROM (EXCLUDED.target_chapter_id,EXCLUDED.label)',
          [
            choice.id,
            story.id,
            story.chapters[choice.source].id,
            story.chapters[choice.target].id,
            choice.label,
            choice.position,
          ],
        );
      await client.query(
        "UPDATE stories SET status='published',start_chapter_id=$2,published_at=COALESCE(published_at,now()) WHERE id=$1 AND status='draft'",
        [story.id, story.chapters[0].id],
      );
    }
    const draft = {
      id: demoIds.draftStory,
      title: 'A Signal Beyond the Moon',
      description:
        'An unfinished science-fiction story for practicing chapter editing, choices, validation, and publication.',
    };
    await client.query(
      "INSERT INTO stories (id,author_id,title,description,genre,cover_key) VALUES ($1,$2,$3,$4,'science-fiction','distant-orbit') ON CONFLICT (id) DO NOTHING",
      [draft.id, demoIds.memberA, draft.title, draft.description],
    );
    await client.query(
      'INSERT INTO chapters (id,story_id,title,body,is_ending) VALUES ($1,$2,$3,$4,false) ON CONFLICT (id) DO NOTHING',
      [
        '30000000-0000-4000-8000-000000000006',
        draft.id,
        'An Unfamiliar Frequency',
        'The observatory receives a radio signal from the far side of the moon. It contains the voice of a colleague who is standing beside you. Before either of you can speak, the transmission asks you to keep the antenna pointed away from Earth.',
      ],
    );
    for (const opening of openings)
      await client.query(
        "INSERT INTO community_starters (id,author_id,title,description,genre,cover_key,opening_body,status,published_at,source_chapter_id,title_tr) VALUES ($1,$2,$3,$4,$5,$6,$7,'published',now(),$8,$9) ON CONFLICT (id) DO UPDATE SET title_tr=EXCLUDED.title_tr",
        [
          opening.id,
          demoIds.admin,
          opening.title,
          opening.description,
          opening.genre,
          opening.coverKey,
          opening.body,
          opening.sourceChapter === undefined ? null : chapters[opening.sourceChapter].id,
          translateContent(opening.title, 'tr'),
        ],
      );
    for (const part of parts)
      await client.query(
        'INSERT INTO community_parts (id,starter_id,parent_part_id,author_id,title,body,is_ending,depth) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING',
        [
          part.id,
          part.starterId,
          part.parentId,
          part.authorId,
          part.title,
          part.body,
          part.isEnding,
          part.depth,
        ],
      );
    return {
      accounts: accounts.map(([id, email, , , role]) => ({ id, email, role })),
      stories: [...bundledStories, draft].map(({ id, title }) => ({ id, title })),
      communityStories: openings.map(({ id, title }) => ({ id, title })),
    };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  loadEnvironment();
  let pool;
  try {
    const config = readConfig();
    const options = readSeedOptions(process.env, {
      allowProduction: process.argv.includes('--allow-production'),
    });
    pool = createPool(config.databaseUrl);
    console.log(JSON.stringify(await seedDemo(pool, options), null, 2));
  } catch {
    console.error(
      'Demo seed failed. Check migrations, seed credentials, existing fixture identities, and production opt-in. No credentials are logged.',
    );
    process.exitCode = 1;
  } finally {
    await pool?.end();
  }
}
